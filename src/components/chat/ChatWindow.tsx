"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import ChatBubble from "./ChatBubble";
import ChatInput from "./ChatInput";
import ChatRating from "./ChatRating";
import PreChatForm from "./PreChatForm";
import { X, Minus } from "lucide-react";

// Chat backend is SimCard (ASP.NET Core) — endpoints are public/anonymous
// (WebChatController), CORS-whitelisted for this site's origin. visitorId acts
// as the "auth": a random UUID nobody else can guess.
const SIMCARD_API = process.env.NEXT_PUBLIC_SIMCARD_API_URL || "http://localhost:5002";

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

  if (m.contentType === "image" || m.contentType === "file" || m.contentType === "product") {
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

interface ChatWindowProps {
  visitorId: string;
  locale: string;
  onClose: () => void;
  onMinimize: () => void;
  isFullScreen?: boolean;
  translations: {
    title: string;
    placeholder: string;
    offline: string;
    preChatTitle: string;
    preChatName: string;
    preChatEmail: string;
    startChat: string;
    skip: string;
    ratingTitle: string;
    ratingThanks: string;
    connecting: string;
  };
}

export default function ChatWindow({
  visitorId,
  locale,
  onClose,
  onMinimize,
  isFullScreen = false,
  translations: t,
}: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversationStatus, setConversationStatus] = useState<string>("WAITING");
  const [showPreChat, setShowPreChat] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const hasInitRef = useRef(false);
  const startingRef = useRef(false);

  // Track the visible viewport so the full-screen mobile window fits the area
  // above the on-screen keyboard and adapts to each device's chrome. Without
  // this the keyboard reflows the layout and taps land on the wrong control.
  const [viewport, setViewport] = useState<{ h: number; top: number } | null>(null);
  useEffect(() => {
    if (!isFullScreen || typeof window === "undefined" || !window.visualViewport) {
      return;
    }
    const vv = window.visualViewport;
    const update = () => setViewport({ h: vv.height, top: vv.offsetTop });
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, [isFullScreen]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  // Merge incoming messages into state, de-duplicated by id and kept in order.
  const mergeMessages = useCallback((incoming: Message[]) => {
    setMessages((prev) => {
      const byId = new Map(prev.map((m) => [m.id, m]));
      for (const m of incoming) byId.set(m.id, m);
      return Array.from(byId.values()).sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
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
        const checkRes = await fetch(`${SIMCARD_API}/api/webchat/conversations`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visitorId, visitorLocale: locale, checkOnly: true }),
        });
        if (checkRes.ok) {
          const conv = await checkRes.json();
          if (conv?.conversationId) {
            const id = String(conv.conversationId);
            setConversationId(id);
            setMessages((conv.messages || []).map((m: SimCardMessage) => mapMessage(m, id)));
            setConversationStatus(conv.status === "resolved" ? "CLOSED" : "ACTIVE");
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
  useEffect(() => {
    if (!conversationId) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch(
          `${SIMCARD_API}/api/webchat/conversations/${conversationId}/messages?visitorId=${encodeURIComponent(visitorId)}`,
          { cache: "no-store" }
        );
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (cancelled) return;
        if (Array.isArray(data.messages)) {
          mergeMessages(data.messages.map((m: SimCardMessage) => mapMessage(m, conversationId)));
        }
        if (data.status) setConversationStatus(data.status === "resolved" ? "CLOSED" : "ACTIVE");
      } catch {
        /* ignore */
      }
    };
    poll();
    const interval = setInterval(poll, 3000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [conversationId, visitorId, mergeMessages]);

  // Scroll on new messages
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const startConversation = async (preChatData: { name?: string; email?: string }) => {
    setShowPreChat(false);
    if (conversationId || startingRef.current) return; // Already started
    startingRef.current = true;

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
      if (res.ok) {
        const conv = await res.json();
        if (conv?.conversationId) {
          const id = String(conv.conversationId);
          setConversationId(id);
          setConversationStatus(conv.status === "resolved" ? "CLOSED" : "ACTIVE");
          setMessages((conv.messages || []).map((m: SimCardMessage) => mapMessage(m, id)));
        }
      }
    } catch {
      /* ignore */
    } finally {
      startingRef.current = false;
    }
  };

  const sendMessage = async (content: string) => {
    const id = conversationId;
    if (!id) return;
    try {
      const res = await fetch(`${SIMCARD_API}/api/webchat/conversations/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitorId, contentType: "text", text: content }),
      });
      if (res.ok) mergeMessages([mapMessage(await res.json(), id)]);
    } catch {
      /* ignore */
    }
  };

  const sendFile = async (file: File) => {
    const id = conversationId;
    if (!id) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const upRes = await fetch(`${SIMCARD_API}/api/webchat/attachments/upload`, {
        method: "POST",
        body: formData,
      });
      if (!upRes.ok) throw new Error("Upload failed");
      const { url } = await upRes.json();

      const res = await fetch(`${SIMCARD_API}/api/webchat/conversations/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitorId,
          contentType: "image",
          attachmentsJson: JSON.stringify([{ url, fileName: file.name, size: file.size }]),
        }),
      });
      if (res.ok) mergeMessages([mapMessage(await res.json(), id)]);
    } catch {
      alert("Failed to upload file. Please try again.");
    }
  };

  const handleRate = async (rating: number) => {
    if (!conversationId) return;
    await fetch(`${SIMCARD_API}/api/webchat/conversations/${conversationId}/rating`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visitorId, rating }),
    }).catch(() => {});
  };

  return (
    <div
      className={`flex flex-col bg-white ${
        isFullScreen
          ? "fixed left-0 right-0 top-0 z-[9999]"
          : "h-[520px] max-h-[calc(100dvh-2rem)] w-[380px] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl shadow-2xl"
      }`}
      style={
        isFullScreen
          ? viewport
            ? { height: `${viewport.h}px`, transform: `translateY(${viewport.top}px)` }
            : { height: "100dvh" }
          : undefined
      }
    >
      {/* Header */}
      <div className="flex items-center justify-between bg-accent px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
            <svg className="h-4 w-4 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7z" />
            </svg>
          </div>
          <p className="text-sm font-semibold text-white">{t.title}</p>
        </div>
        <div className="flex items-center gap-1">
          {!isFullScreen && (
            <button
              onClick={onMinimize}
              className="rounded-full p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
            >
              <Minus size={16} />
            </button>
          )}
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-3 py-2">
        {showPreChat ? (
          <PreChatForm
            onSubmit={startConversation}
            title={t.preChatTitle}
            nameLabel={t.preChatName}
            emailLabel={t.preChatEmail}
            startLabel={t.startChat}
            skipLabel={t.skip}
          />
        ) : (
          <>
            {messages.map((msg) => (
              <ChatBubble
                key={msg.id}
                senderType={msg.senderType}
                messageType={msg.messageType}
                content={msg.content}
                metadata={msg.metadata}
                senderName={msg.senderName}
                createdAt={msg.createdAt}
                isRead={msg.isRead}
                locale={locale}
              />
            ))}
            {conversationStatus === "CLOSED" && (
              <ChatRating
                onRate={handleRate}
                title={t.ratingTitle}
                thankYou={t.ratingThanks}
              />
            )}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input */}
      {!showPreChat && conversationStatus !== "CLOSED" && (
        <ChatInput
          onSend={sendMessage}
          onSendFile={sendFile}
          onTyping={() => {}}
          placeholder={t.placeholder}
          disabled={false}
        />
      )}
    </div>
  );
}

// Helpers
function getBrowserName(ua: string): string {
  if (ua.includes("Firefox")) return "Firefox";
  if (ua.includes("Edg")) return "Edge";
  if (ua.includes("Chrome")) return "Chrome";
  if (ua.includes("Safari")) return "Safari";
  return "Other";
}
