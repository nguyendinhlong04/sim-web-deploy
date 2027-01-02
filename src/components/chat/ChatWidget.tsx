"use client";

import { useState, useEffect, useCallback } from "react";
import { MessageCircle } from "lucide-react";
import ChatWindow from "./ChatWindow";
import { track } from "@/lib/analytics";
import { OPEN_CHAT_EVENT } from "@/lib/chat";

interface ChatWidgetProps {
  locale: string;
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

// crypto.randomUUID() is missing on iOS Safari < 15.4 and older Android
// WebViews; throwing here would take down the whole page tree, so fall back
// to a manual v4 UUID.
function generateId(): string {
  try {
    if (
      typeof crypto !== "undefined" &&
      typeof crypto.randomUUID === "function"
    ) {
      return crypto.randomUUID();
    }
  } catch {
    /* fall through */
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex
    .slice(6, 8)
    .join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10, 16).join("")}`;
}

function getVisitorId(): string {
  if (typeof window === "undefined") return "";
  // localStorage can throw (e.g. old Safari private mode) — degrade to a
  // session-only id rather than breaking the widget.
  try {
    let id = localStorage.getItem("chat_visitor_id");
    if (!id) {
      id = "v_" + generateId();
      localStorage.setItem("chat_visitor_id", id);
    }
    return id;
  } catch {
    return "v_" + generateId();
  }
}

export default function ChatWidget({ locale, translations }: ChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [visitorId, setVisitorId] = useState("");
  const [draft, setDraft] = useState("");

  useEffect(() => {
    setVisitorId(getVisitorId());
    setIsMobile(window.innerWidth < 768);

    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Lock body scroll while the full-screen chat is open. Without this, touch
  // scrolling chains through to the page behind the chat (iOS especially), so
  // closing the chat drops the visitor at a random scroll position.
  useEffect(() => {
    if (!(isOpen && isMobile)) return;
    const body = document.body;
    const scrollY = window.scrollY;
    const prev = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflow: body.style.overflow,
    };
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";
    return () => {
      body.style.position = prev.position;
      body.style.top = prev.top;
      body.style.left = prev.left;
      body.style.right = prev.right;
      body.style.width = prev.width;
      body.style.overflow = prev.overflow;
      window.scrollTo(0, scrollY);
    };
  }, [isOpen, isMobile]);

  // Buttons elsewhere on the site open the chat, with a message about the
  // product being viewed ready to send.
  useEffect(() => {
    const open = (e: Event) => {
      setDraft((e as CustomEvent<string | undefined>).detail ?? "");
      setIsOpen(true);
    };
    window.addEventListener(OPEN_CHAT_EVENT, open);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, open);
  }, []);

  const handleOpen = useCallback(() => {
    track("chat_click", { button: "bubble" });
    setIsOpen(true);
  }, []);

  const handleClose = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handleMinimize = useCallback(() => {
    setIsOpen(false);
  }, []);

  if (!visitorId) return null;

  return (
    <>
      {/* Chat Window — HTTP polling only (chat backend is now SimCard, no
          anonymous realtime channel is exposed to visitors). */}
      {isOpen && (
        <div
          className={
            isMobile
              ? "rise fixed inset-0 z-[9999]"
              : "pop fixed bottom-6 right-6 z-[9999] origin-bottom-right"
          }
        >
          <ChatWindow
            visitorId={visitorId}
            locale={locale}
            draft={draft}
            onClose={handleClose}
            onMinimize={handleMinimize}
            isFullScreen={isMobile}
            translations={translations}
          />
        </div>
      )}

      {/* Floating Button — bottom offset respects gesture-nav / home-indicator
          safe areas on edge-to-edge mobile browsers. */}
      {!isOpen && (
        <button
          onClick={handleOpen}
          className="chat-bubble fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom,0px))] right-6 z-[9998] flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white shadow-lg transition-all hover:scale-105 hover:bg-accent-dark hover:shadow-xl active:scale-95"
          aria-label="Open chat"
        >
          <MessageCircle size={24} />
        </button>
      )}
    </>
  );
}
