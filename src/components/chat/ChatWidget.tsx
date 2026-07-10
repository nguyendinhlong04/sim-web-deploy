"use client";

import { useState, useEffect, useCallback } from "react";
import { MessageCircle } from "lucide-react";
import ChatWindow from "./ChatWindow";

interface ChatWidgetProps {
  locale: string;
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

function getVisitorId(): string {
  if (typeof window === "undefined") return "";
  let id = localStorage.getItem("chat_visitor_id");
  if (!id) {
    id = "v_" + crypto.randomUUID();
    localStorage.setItem("chat_visitor_id", id);
  }
  return id;
}

export default function ChatWidget({ locale, translations }: ChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [visitorId, setVisitorId] = useState("");

  useEffect(() => {
    setVisitorId(getVisitorId());
    setIsMobile(window.innerWidth < 768);

    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleOpen = useCallback(() => {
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
              ? "fixed inset-0 z-[9999]"
              : "fixed bottom-6 right-6 z-[9999]"
          }
        >
          <ChatWindow
            visitorId={visitorId}
            locale={locale}
            onClose={handleClose}
            onMinimize={handleMinimize}
            isFullScreen={isMobile}
            translations={translations}
          />
        </div>
      )}

      {/* Floating Button */}
      {!isOpen && (
        <button
          onClick={handleOpen}
          className="fixed bottom-6 right-6 z-[9998] flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white shadow-lg transition-all hover:scale-105 hover:bg-accent-dark hover:shadow-xl active:scale-95"
          aria-label="Open chat"
        >
          <MessageCircle size={24} />
        </button>
      )}
    </>
  );
}
