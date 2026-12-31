"use client";

import { OPEN_CHAT_EVENT } from "@/lib/chat";

type Props = { children: React.ReactNode; draft?: string };

export default function AskInChat({ children, draft }: Props) {
  return (
    <button
      type="button"
      onClick={() =>
        window.dispatchEvent(new CustomEvent(OPEN_CHAT_EVENT, { detail: draft }))
      }
      className="min-h-12 w-full rounded-[14px] border border-line bg-white px-6 py-3 text-[15px] font-semibold text-ink transition-colors duration-200 hover:border-ink sm:w-auto"
    >
      {children}
    </button>
  );
}
