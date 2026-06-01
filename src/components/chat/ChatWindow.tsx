"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Socket } from "socket.io-client";
import { CHAT_EVENTS } from "@/lib/chat-events";
import ChatBubble from "./ChatBubble";
import ChatInput from "./ChatInput";
import ChatRating from "./ChatRating";
import PreChatForm from "./PreChatForm";
import { X, Minus, Wifi, WifiOff } from "lucide-react";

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

interface ChatWindowProps {
  socket: Socket | null;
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
  socket,
  visitorId,
  locale,
  onClose,
  onMinimize,
  isFullScreen = false,
  translations: t,
}: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  // Mirror of conversationId so socket listeners always read the latest value
  // (the listener effect subscribes once and would otherwise close over a stale
  // null during the create round-trip, dropping live messages).
  const conversationIdRef = useRef<string | null>(null);
  useEffect(() => {
    conversationIdRef.current = conversationId;
  }, [conversationId]);
  const [conversationStatus, setConversationStatus] = useState<string>("WAITING");
  const [agentsOnline, setAgentsOnline] = useState(false);
  const [showPreChat, setShowPreChat] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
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
        // creating one. A brand-new visitor gets `null` here and stays on the
        // pre-chat form (the conversation is created via socket once they
        // submit/skip it).
        const checkRes = await fetch("/api/chat/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visitorId, visitorLocale: locale, checkOnly: true }),
        });
        if (checkRes.ok) {
          const conv = await checkRes.json();
          if (conv?.id) {
            setConversationId(conv.id);
            setMessages(conv.messages ?? []);
            setConversationStatus(conv.status);
            setShowPreChat(false);
            socket?.emit(CHAT_EVENTS.JOIN_ROOM, { conversationId: conv.id });
          }
        }
      } catch {
        // No existing conversation
      }
    };

    loadExisting();
  }, [visitorId, locale, socket]);

  // Optional socket listeners — instant delivery when a socket server is
  // reachable (custom server.ts). Chat still works fully without it via polling.
  useEffect(() => {
    if (!socket) return;
    const onConnect = () => {
      if (conversationIdRef.current) {
        socket.emit(CHAT_EVENTS.JOIN_ROOM, {
          conversationId: conversationIdRef.current,
        });
      }
    };

    const onNewMessage = (msg: Message) => {
      if (msg.conversationId === conversationIdRef.current) {
        mergeMessages([msg]);
      }
    };

    const onTypingStart = () => setIsTyping(true);
    const onTypingStop = () => setIsTyping(false);
    const onAgentsStatus = (data: { online: boolean }) => setAgentsOnline(data.online);
    const onConvClosed = (data: { conversationId: string }) => {
      if (data.conversationId === conversationIdRef.current) {
        setConversationStatus("CLOSED");
      }
    };

    socket.on("connect", onConnect);
    socket.on(CHAT_EVENTS.NEW_MESSAGE, onNewMessage);
    socket.on(CHAT_EVENTS.TYPING_START, onTypingStart);
    socket.on(CHAT_EVENTS.TYPING_STOP, onTypingStop);
    socket.on(CHAT_EVENTS.AGENTS_STATUS, onAgentsStatus);
    socket.on(CHAT_EVENTS.CLOSE_CONVERSATION, onConvClosed);

    return () => {
      socket.off("connect", onConnect);
      socket.off(CHAT_EVENTS.NEW_MESSAGE, onNewMessage);
      socket.off(CHAT_EVENTS.TYPING_START, onTypingStart);
      socket.off(CHAT_EVENTS.TYPING_STOP, onTypingStop);
      socket.off(CHAT_EVENTS.AGENTS_STATUS, onAgentsStatus);
      socket.off(CHAT_EVENTS.CLOSE_CONVERSATION, onConvClosed);
    };
  }, [socket, mergeMessages]);

  // HTTP polling — the reliable transport. Fetches the conversation (messages +
  // status) every few seconds so chat works even with no socket server (Vercel).
  useEffect(() => {
    if (!conversationId) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch(`/api/chat/conversations/${conversationId}`, {
          cache: "no-store",
        });
        if (!res.ok || cancelled) return;
        const conv = await res.json();
        if (cancelled) return;
        if (Array.isArray(conv.messages)) mergeMessages(conv.messages);
        if (conv.status) setConversationStatus(conv.status);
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
  }, [conversationId, mergeMessages]);

  // Agent online status (polled; socket updates it too when connected).
  useEffect(() => {
    let cancelled = false;
    const check = () => {
      fetch("/api/chat/online-status", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          if (!cancelled) setAgentsOnline(!!d.online);
        })
        .catch(() => {});
    };
    check();
    const interval = setInterval(check, 20000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  // Scroll on new messages
  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, scrollToBottom]);

  const startConversation = async (preChatData: { name?: string; email?: string }) => {
    setShowPreChat(false);
    if (conversationId || startingRef.current) return; // Already started
    startingRef.current = true;

    const ua = navigator.userAgent;
    const isMobile = /Mobile|Android|iPhone/i.test(ua);

    try {
      // Create/resume over HTTP (works without a socket server). The server
      // resumes by email when provided and returns the conversation + history.
      const res = await fetch("/api/chat/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitorId,
          visitorName: preChatData.name,
          visitorEmail: preChatData.email,
          visitorLocale: locale,
          visitorDevice: isMobile ? "mobile" : "desktop",
          visitorBrowser: getBrowserName(ua),
          visitorOs: getOSName(ua),
          pageUrl: window.location.href,
        }),
      });
      if (res.ok) {
        const conv = await res.json();
        if (conv?.id) {
          setConversationId(conv.id);
          setConversationStatus(conv.status ?? "WAITING");
          setMessages(conv.messages ?? []);
          socket?.emit(CHAT_EVENTS.JOIN_ROOM, { conversationId: conv.id });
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
      const res = await fetch(`/api/chat/conversations/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderType: "VISITOR",
          senderId: visitorId,
          messageType: "TEXT",
          content,
        }),
      });
      if (res.ok) mergeMessages([await res.json()]);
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
      const upRes = await fetch("/api/upload", { method: "POST", body: formData });
      if (!upRes.ok) throw new Error("Upload failed");
      const { url } = await upRes.json();

      const isImage = file.type.startsWith("image/");
      const res = await fetch(`/api/chat/conversations/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderType: "VISITOR",
          senderId: visitorId,
          messageType: isImage ? "IMAGE" : "FILE",
          content: file.name,
          metadata: JSON.stringify({
            url,
            fileName: file.name,
            fileSize: file.size,
            fileType: file.type,
          }),
        }),
      });
      if (res.ok) mergeMessages([await res.json()]);
    } catch {
      alert("Failed to upload file. Please try again.");
    }
  };

  const handleTyping = (typing: boolean) => {
    // Typing indicators are best-effort over socket only (cosmetic).
    if (!conversationId || !socket) return;
    socket.emit(
      typing ? CHAT_EVENTS.TYPING_START : CHAT_EVENTS.TYPING_STOP,
      { conversationId, senderType: "VISITOR" }
    );
  };

  const handleRate = async (rating: number) => {
    if (!conversationId) return;
    await fetch(`/api/chat/conversations/${conversationId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating }),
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
      <div className="flex items-center justify-between bg-blue-600 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
            <svg className="h-4 w-4 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">{t.title}</p>
            <div className="flex items-center gap-1">
              {agentsOnline ? (
                <Wifi size={10} className="text-green-300" />
              ) : (
                <WifiOff size={10} className="text-blue-200" />
              )}
              <span className="text-[10px] text-blue-200">
                {agentsOnline ? "Online" : t.offline}
              </span>
            </div>
          </div>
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
            {isTyping && (
              <div className="my-1 flex justify-start">
                <div className="rounded-2xl rounded-bl-md bg-gray-100 px-4 py-2">
                  <div className="flex gap-1">
                    <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: "0ms" }} />
                    <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: "150ms" }} />
                    <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              </div>
            )}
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
          onTyping={handleTyping}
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

function getOSName(ua: string): string {
  if (ua.includes("Windows")) return "Windows";
  if (ua.includes("Mac")) return "macOS";
  if (ua.includes("Linux")) return "Linux";
  if (ua.includes("Android")) return "Android";
  if (ua.includes("iPhone") || ua.includes("iPad")) return "iOS";
  return "Other";
}
