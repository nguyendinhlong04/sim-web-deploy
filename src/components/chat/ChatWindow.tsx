"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import ChatBubble from "./ChatBubble";
import ChatInput from "./ChatInput";
import ChatRating from "./ChatRating";
import PreChatForm from "./PreChatForm";
import { X, Minus, RefreshCw } from "lucide-react";
import { SIMCARD_URL as SIMCARD_API } from "@/lib/simcard";

// Chat backend is SimCard (ASP.NET Core) — endpoints are public/anonymous
// (WebChatController), CORS-whitelisted for this site's origin. visitorId acts
// as the "auth": a random UUID nobody else can guess.

const POLL_INTERVAL = 3000;
const POLL_MAX_BACKOFF = 15000;

interface Message {
  id: string;
  conversationId: string;
  senderType: string;
  senderId?: string | null;
  senderName?: string | null;
  messageType: string;
  content: string;
  metadata?: string | null;
  isRead: boolean;
  createdAt: string;
  // Local-only delivery state for optimistic messages (never comes from the
  // server): pending = in flight, failed = tap to retry. `file` is kept so a
  // failed attachment can be re-uploaded without re-picking it.
  pending?: boolean;
  failed?: boolean;
  file?: File;
}

interface SimCardMessage {
  id: number;
  direction: "in" | "out";
  contentType: string;
  text?: string | null;
  attachmentsJson?: string | null;
  sentAt?: string | null;
}

function mapMessage(m: SimCardMessage, conversationId: string): Message {
  let metadata: string | undefined;
  let content = m.text || "";
  let messageType = "TEXT";

  if (
    m.contentType === "image" ||
    m.contentType === "file" ||
    m.contentType === "product"
  ) {
    let first: Record<string, unknown> | null = null;
    try {
      const atts = m.attachmentsJson ? JSON.parse(m.attachmentsJson) : [];
      first = Array.isArray(atts) ? atts[0] : null;
    } catch {
      first = null;
    }
    if (first) {
      if (m.contentType === "product") {
        messageType = "PRODUCT";
        metadata = JSON.stringify({
          productName: first.productName,
          productSlug: first.productSlug,
          productPrice: first.productPrice,
          productPromoPrice: first.productPromoPrice,
          productImage: first.productImage,
        });
      } else {
        messageType = m.contentType === "image" ? "IMAGE" : "FILE";
        metadata = JSON.stringify({
          url: first.url,
          fileName: first.fileName,
          fileSize: first.size,
        });
        content = content || (first.fileName as string) || "";
      }
    }
  }

  return {
    id: String(m.id),
    conversationId,
    senderType: m.direction === "in" ? "VISITOR" : "AGENT",
    messageType,
    content,
    metadata,
    isRead: true,
    createdAt: m.sentAt || new Date().toISOString(),
  };
}

const byCreatedAt = (a: Message, b: Message) =>
  new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();

// Mobile cameras produce 5–20MB photos that are slow to upload on cellular and
// often exceed the server's 10MB cap. Downscale big images to a chat-friendly
// JPEG client-side; on any failure (old WebKit, exotic format) send the original.
async function compressImage(file: File): Promise<File> {
  if (
    !file.type.startsWith("image/") ||
    file.type === "image/gif" ||
    file.size < 1_000_000
  ) {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file, {
      imageOrientation: "from-image",
    });
    const MAX_DIM = 1600;
    const scale = Math.min(1, MAX_DIM / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.82),
    );
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", {
      type: "image/jpeg",
    });
  } catch {
    return file;
  }
}

interface ChatWindowProps {
  visitorId: string;
  locale: string;
  draft: string;
  onClose: () => void;
  onMinimize: () => void;
  isFullScreen?: boolean;
  translations: {
    title: string;
    placeholder: string;
    offline: string;
    preChatTitle: string;
    preChatSubtitle: string;
    preChatName: string;
    preChatEmail: string;
    startChat: string;
    skip: string;
    ratingTitle: string;
    ratingThanks: string;
    connecting: string;
    sendFailed: string;
  };
}

export default function ChatWindow({
  visitorId,
  locale,
  draft,
  onClose,
  onMinimize,
  isFullScreen = false,
  translations: t,
}: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversationStatus, setConversationStatus] =
    useState<string>("WAITING");
  const [showPreChat, setShowPreChat] = useState(true);
  const [connectionLost, setConnectionLost] = useState(false);
  const hasInitRef = useRef(false);
  const startingRef = useRef(false);
  const localSeqRef = useRef(0);
  const objectUrlsRef = useRef<Map<string, string>>(new Map());

  // Scroll state: only auto-scroll when the user is already near the bottom
  // (or just sent something), so polling never yanks them away from history
  // they scrolled up to read.
  const bodyRef = useRef<HTMLDivElement>(null);
  const nearBottomRef = useRef(true);
  const forceScrollRef = useRef(false);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const el = bodyRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  const handleBodyScroll = useCallback(() => {
    const el = bodyRef.current;
    if (!el) return;
    nearBottomRef.current =
      el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }, []);

  // Track the visible viewport so the full-screen mobile window fits the area
  // above the on-screen keyboard and adapts to each device's chrome. Without
  // this the keyboard reflows the layout and taps land on the wrong control.
  const [viewport, setViewport] = useState<{ h: number; top: number } | null>(
    null,
  );
  useEffect(() => {
    if (
      !isFullScreen ||
      typeof window === "undefined" ||
      !window.visualViewport
    ) {
      return;
    }
    const vv = window.visualViewport;
    const update = () => {
      setViewport({ h: vv.height, top: vv.offsetTop });
      // Keyboard opening shrinks the message list; keep the latest messages
      // in view if the user was reading them.
      if (nearBottomRef.current) {
        requestAnimationFrame(() => scrollToBottom("auto"));
      }
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, [isFullScreen, scrollToBottom]);

  // Revoke preview object URLs for optimistic attachments on unmount.
  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
  }, []);

  // Merge incoming messages into state, de-duplicated by id and kept in order.
  // Returns the SAME array when nothing changed so downstream effects (like
  // auto-scroll) don't fire on every poll tick.
  const mergeMessages = useCallback((incoming: Message[]) => {
    setMessages((prev) => {
      const byId = new Map(prev.map((m) => [m.id, m]));
      let changed = false;
      for (const m of incoming) {
        const existing = byId.get(m.id);
        if (
          !existing ||
          existing.content !== m.content ||
          existing.isRead !== m.isRead ||
          existing.createdAt !== m.createdAt
        ) {
          byId.set(m.id, m);
          changed = true;
        }
      }
      if (!changed) return prev;
      return Array.from(byId.values()).sort(byCreatedAt);
    });
  }, []);

  // Initialize and load existing conversation
  useEffect(() => {
    if (hasInitRef.current) return;
    hasInitRef.current = true;

    const loadExisting = async () => {
      try {
        // Read-only existence probe: restores an in-progress chat without
        // creating one. A brand-new visitor gets 404 here and stays on the
        // pre-chat form (the conversation is created when they submit/skip it).
        const checkRes = await fetch(
          `${SIMCARD_API}/api/webchat/conversations`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              visitorId,
              visitorLocale: locale,
              checkOnly: true,
            }),
          },
        );
        if (checkRes.ok) {
          const conv = await checkRes.json();
          if (conv?.conversationId) {
            const id = String(conv.conversationId);
            setConversationId(id);
            setMessages(
              (conv.messages || []).map((m: SimCardMessage) =>
                mapMessage(m, id),
              ),
            );
            setConversationStatus(
              conv.status === "resolved" ? "CLOSED" : "ACTIVE",
            );
            setShowPreChat(false);
          }
        }
      } catch {
        // No existing conversation
      }
    };

    loadExisting();
  }, [visitorId, locale]);

  // HTTP polling — the only transport (SimCard exposes no anonymous realtime
  // channel to visitors; staff replies are picked up here within ~3s).
  // Self-scheduling loop instead of setInterval so slow mobile networks never
  // stack overlapping requests; pauses while the tab is hidden (battery/data)
  // and resumes instantly on visibility/online; backs off while failing.
  useEffect(() => {
    if (!conversationId) return;
    let cancelled = false;
    let inFlight = false;
    let failures = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const schedule = (ms: number) => {
      if (cancelled) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(tick, ms);
    };

    const tick = async () => {
      if (cancelled || inFlight) return;
      if (document.hidden) return; // visibilitychange restarts the loop
      inFlight = true;
      try {
        const res = await fetch(
          `${SIMCARD_API}/api/webchat/conversations/${conversationId}/messages?visitorId=${encodeURIComponent(visitorId)}`,
          { cache: "no-store" },
        );
        if (!res.ok) throw new Error(`poll ${res.status}`);
        const data = await res.json();
        if (!cancelled) {
          failures = 0;
          setConnectionLost(false);
          if (Array.isArray(data.messages)) {
            mergeMessages(
              data.messages.map((m: SimCardMessage) =>
                mapMessage(m, conversationId),
              ),
            );
          }
          if (data.status) {
            setConversationStatus(
              data.status === "resolved" ? "CLOSED" : "ACTIVE",
            );
          }
        }
      } catch {
        if (!cancelled) {
          failures++;
          if (failures >= 2) setConnectionLost(true);
        }
      } finally {
        inFlight = false;
      }
      schedule(
        Math.min(
          POLL_INTERVAL * 2 ** Math.max(0, failures - 1),
          POLL_MAX_BACKOFF,
        ),
      );
    };

    const onVisibilityChange = () => {
      if (!document.hidden) tick();
    };
    const onOnline = () => tick();

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("online", onOnline);
    tick();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("online", onOnline);
    };
  }, [conversationId, visitorId, mergeMessages]);

  // Scroll on new messages — but never steal the user's position while they
  // read history (mergeMessages keeps the array identity when nothing changed,
  // so this only runs on real updates).
  useEffect(() => {
    if (forceScrollRef.current) {
      forceScrollRef.current = false;
      scrollToBottom();
    } else if (nearBottomRef.current) {
      scrollToBottom();
    }
  }, [messages, scrollToBottom]);

  const startConversation = async (preChatData: {
    name?: string;
    email?: string;
  }) => {
    if (conversationId || startingRef.current) return; // Already started
    startingRef.current = true;
    setShowPreChat(false);

    const ua = navigator.userAgent;
    const isMobile = /Mobile|Android|iPhone/i.test(ua);

    try {
      const res = await fetch(`${SIMCARD_API}/api/webchat/conversations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitorId,
          visitorName: preChatData.name,
          visitorEmail: preChatData.email,
          visitorLocale: locale,
          visitorDevice: isMobile ? "mobile" : "desktop",
          visitorBrowser: getBrowserName(ua),
          pageUrl: window.location.href,
        }),
      });
      if (!res.ok) throw new Error(`start ${res.status}`);
      const conv = await res.json();
      if (conv?.conversationId) {
        const id = String(conv.conversationId);
        setConversationId(id);
        setConversationStatus(conv.status === "resolved" ? "CLOSED" : "ACTIVE");
        setMessages(
          (conv.messages || []).map((m: SimCardMessage) => mapMessage(m, id)),
        );
        setConnectionLost(false);
      }
    } catch {
      // Couldn't reach the backend (flaky mobile network): put the visitor
      // back on the pre-chat form so "Start chat" can be retried, and surface
      // the connection banner instead of a dead, input-only window.
      setShowPreChat(true);
      setConnectionLost(true);
    } finally {
      startingRef.current = false;
    }
  };

  // --- Optimistic sending -------------------------------------------------
  // Messages appear instantly with a pending state; on network failure they
  // flip to failed with tap-to-retry instead of silently disappearing (the #1
  // complaint on flaky mobile connections).

  const deliverText = useCallback(
    async (localId: string, convId: string, content: string) => {
      try {
        const res = await fetch(
          `${SIMCARD_API}/api/webchat/conversations/${convId}/messages`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              visitorId,
              contentType: "text",
              text: content,
            }),
          },
        );
        if (!res.ok) throw new Error(`send ${res.status}`);
        const real = mapMessage(await res.json(), convId);
        setMessages((prev) => {
          const withoutTemp = prev.filter((m) => m.id !== localId);
          if (withoutTemp.some((m) => m.id === real.id)) return withoutTemp;
          return [...withoutTemp, real].sort(byCreatedAt);
        });
      } catch {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === localId ? { ...m, pending: false, failed: true } : m,
          ),
        );
      }
    },
    [visitorId],
  );

  const deliverFile = useCallback(
    async (localId: string, convId: string, file: File, caption?: string) => {
      try {
        const toSend = await compressImage(file);
        const formData = new FormData();
        formData.append("file", toSend);
        const upRes = await fetch(
          `${SIMCARD_API}/api/webchat/attachments/upload`,
          {
            method: "POST",
            body: formData,
          },
        );
        if (!upRes.ok) throw new Error("Upload failed");
        const { url } = await upRes.json();

        const isImage = toSend.type.startsWith("image/");
        const res = await fetch(
          `${SIMCARD_API}/api/webchat/conversations/${convId}/messages`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              visitorId,
              contentType: isImage ? "image" : "file",
              text: caption,
              attachmentsJson: JSON.stringify([
                { url, fileName: toSend.name, size: toSend.size },
              ]),
            }),
          },
        );
        if (!res.ok) throw new Error("Send failed");
        const real = mapMessage(await res.json(), convId);
        const objUrl = objectUrlsRef.current.get(localId);
        if (objUrl) {
          URL.revokeObjectURL(objUrl);
          objectUrlsRef.current.delete(localId);
        }
        setMessages((prev) => {
          const withoutTemp = prev.filter((m) => m.id !== localId);
          if (withoutTemp.some((m) => m.id === real.id)) return withoutTemp;
          return [...withoutTemp, real].sort(byCreatedAt);
        });
      } catch {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === localId ? { ...m, pending: false, failed: true } : m,
          ),
        );
      }
    },
    [visitorId],
  );

  const sendMessage = (content: string) => {
    const id = conversationId;
    if (!id) return;
    const localId = `local_${++localSeqRef.current}`;
    const temp: Message = {
      id: localId,
      conversationId: id,
      senderType: "VISITOR",
      messageType: "TEXT",
      content,
      isRead: false,
      createdAt: new Date().toISOString(),
      pending: true,
    };
    forceScrollRef.current = true;
    setMessages((prev) => [...prev, temp]);
    deliverText(localId, id, content);
  };

  const sendFile = (file: File, caption?: string) => {
    const id = conversationId;
    if (!id) return;
    const localId = `local_${++localSeqRef.current}`;
    const objUrl = URL.createObjectURL(file);
    objectUrlsRef.current.set(localId, objUrl);
    const isImage = file.type.startsWith("image/");
    const temp: Message = {
      id: localId,
      conversationId: id,
      senderType: "VISITOR",
      messageType: isImage ? "IMAGE" : "FILE",
      content: caption || "",
      metadata: JSON.stringify({
        url: objUrl,
        fileName: file.name,
        fileSize: file.size,
      }),
      isRead: false,
      createdAt: new Date().toISOString(),
      pending: true,
      file,
    };
    forceScrollRef.current = true;
    setMessages((prev) => [...prev, temp]);
    deliverFile(localId, id, file, caption);
  };

  const retryMessage = (msg: Message) => {
    const id = conversationId;
    if (!id || msg.pending) return;
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msg.id ? { ...m, pending: true, failed: false } : m,
      ),
    );
    if (msg.file) {
      deliverFile(msg.id, id, msg.file, msg.content || undefined);
    } else {
      deliverText(msg.id, id, msg.content);
    }
  };

  const handleRate = async (rating: number) => {
    if (!conversationId) return;
    await fetch(
      `${SIMCARD_API}/api/webchat/conversations/${conversationId}/rating`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitorId, rating }),
      },
    ).catch(() => {});
  };

  return (
    <div
      className={`flex flex-col bg-white ${
        isFullScreen
          ? // h-screen is the fallback for browsers without dvh / visualViewport
            // (old WebKit): the inline height below overrides it when valid.
            "fixed left-0 right-0 top-0 z-[9999] h-screen"
          : "h-[520px] max-h-[calc(100dvh-2rem)] w-[380px] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl shadow-2xl"
      }`}
      style={
        isFullScreen
          ? viewport
            ? {
                height: `${viewport.h}px`,
                transform: `translateY(${viewport.top}px)`,
              }
            : { height: "100dvh" }
          : undefined
      }
    >
      {/* Header */}
      <div className="flex items-center justify-between bg-accent px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
            <svg
              className="h-4 w-4 text-white"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7z" />
            </svg>
          </div>
          <p className="text-sm font-semibold text-white">{t.title}</p>
        </div>
        <div className="flex items-center gap-1">
          {!isFullScreen && (
            <button
              onClick={onMinimize}
              aria-label="Minimize chat"
              className="rounded-full p-2 text-white/70 hover:bg-white/10 hover:text-white"
            >
              <Minus size={16} />
            </button>
          )}
          <button
            onClick={onClose}
            aria-label="Close chat"
            className="rounded-full p-2 text-white/70 hover:bg-white/10 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Connection banner — mobile networks drop often; without this the chat
          just looks dead while the poll loop retries in the background. */}
      {connectionLost && (
        <div className="border-b border-amber-100 bg-amber-50 px-3 py-1.5 text-center text-xs text-amber-700">
          {t.connecting}
        </div>
      )}

      {/* Body */}
      <div
        ref={bodyRef}
        onScroll={handleBodyScroll}
        className="flex-1 overflow-y-auto overscroll-contain px-3 py-2 [-webkit-overflow-scrolling:touch]"
      >
        {showPreChat ? (
          <PreChatForm
            onSubmit={startConversation}
            title={t.preChatTitle}
            subtitle={t.preChatSubtitle}
            nameLabel={t.preChatName}
            emailLabel={t.preChatEmail}
            startLabel={t.startChat}
            skipLabel={t.skip}
          />
        ) : (
          <>
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={
                  msg.pending
                    ? "chat-rise opacity-60"
                    : msg.senderType !== "VISITOR" && isFresh(msg.createdAt)
                      ? "chat-rise"
                      : undefined
                }
              >
                <ChatBubble
                  senderType={msg.senderType}
                  messageType={msg.messageType}
                  content={msg.content}
                  metadata={msg.metadata}
                  senderName={msg.senderName}
                  createdAt={msg.createdAt}
                  isRead={msg.isRead}
                  locale={locale}
                />
                {msg.failed && (
                  <button
                    type="button"
                    onClick={() => retryMessage(msg)}
                    className="mb-1 flex w-full items-center justify-end gap-1 text-[11px] text-red-500"
                  >
                    <RefreshCw size={11} />
                    {t.sendFailed}
                  </button>
                )}
              </div>
            ))}
            {conversationStatus === "CLOSED" && (
              <ChatRating
                onRate={handleRate}
                title={t.ratingTitle}
                thankYou={t.ratingThanks}
              />
            )}
          </>
        )}
      </div>

      {/* Input */}
      {!showPreChat && conversationStatus !== "CLOSED" && (
        <ChatInput
          draft={draft}
          onSend={sendMessage}
          onSendFile={sendFile}
          placeholder={t.placeholder}
          disabled={false}
        />
      )}
    </div>
  );
}

// Helpers
/** Just arrived, unlike the older messages shown when the chat opens. */
const isFresh = (sentAt: string) => Date.now() - Date.parse(sentAt) < 15_000;

function getBrowserName(ua: string): string {
  if (ua.includes("Firefox")) return "Firefox";
  if (ua.includes("Edg")) return "Edge";
  if (ua.includes("Chrome")) return "Chrome";
  if (ua.includes("Safari")) return "Safari";
  return "Other";
}
