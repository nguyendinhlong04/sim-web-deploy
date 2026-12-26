"use client";

import { useRef, useState } from "react";
import { MessageCircle } from "lucide-react";

interface PreChatFormProps {
  onSubmit: (data: { name?: string; email?: string }) => void;
  title?: string;
  subtitle?: string;
  nameLabel?: string;
  emailLabel?: string;
  startLabel?: string;
  skipLabel?: string;
}

export default function PreChatForm({
  onSubmit,
  title = "Start a conversation",
  subtitle = "Fill in your details or skip to start chatting right away.",
  nameLabel = "Your name (optional)",
  emailLabel = "Your email (optional)",
  startLabel = "Start chat",
  skipLabel = "Skip",
}: PreChatFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  // A button only fires if the press actually started on it (pointerdown), or
  // it was activated by keyboard (detail === 0). On iOS Safari the on-screen
  // keyboard reflows the layout between touch-down and click, so a tap meant
  // for an input can land as a click on a button — those have no matching
  // pointerdown here and are ignored, preventing an accidental chat start.
  const armedRef = useRef(false);
  const activate = (
    e: React.MouseEvent,
    data: { name?: string; email?: string },
  ) => {
    const isKeyboard = e.detail === 0;
    if (!armedRef.current && !isKeyboard) return;
    armedRef.current = false;
    onSubmit(data);
  };

  return (
    // Top-aligned (not vertically centered) so the form doesn't reflow upward
    // when the mobile keyboard opens.
    <div className="flex flex-col items-center justify-start px-6 pb-8 pt-6">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent/10">
        <MessageCircle className="h-7 w-7 text-accent" />
      </div>
      <h3 className="mb-1 text-base font-semibold text-gray-900">{title}</h3>
      <p className="mb-5 text-center text-xs text-gray-500">{subtitle}</p>
      <div className="w-full max-w-xs space-y-3">
        {/* 16px font on mobile: smaller fonts make iOS Safari zoom the page
            when the field is focused, breaking the fixed chat layout. */}
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={nameLabel}
          autoComplete="name"
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-base outline-none focus:border-accent md:text-sm"
        />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={emailLabel}
          autoComplete="email"
          enterKeyHint="done"
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-base outline-none focus:border-accent md:text-sm"
        />
        <button
          type="button"
          onPointerDown={() => {
            armedRef.current = true;
          }}
          onClick={(e) =>
            activate(e, { name: name || undefined, email: email || undefined })
          }
          className="w-full rounded-lg bg-accent py-2.5 text-sm font-medium text-white hover:bg-accent-dark"
        >
          {startLabel}
        </button>
        <button
          type="button"
          onPointerDown={() => {
            armedRef.current = true;
          }}
          onClick={(e) => activate(e, {})}
          className="w-full text-center text-xs text-gray-400 hover:text-gray-600"
        >
          {skipLabel}
        </button>
      </div>
    </div>
  );
}
