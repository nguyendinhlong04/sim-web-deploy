"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

type Props = { text: string; label: string; doneLabel: string };

export default function CopyButton({ text, label, doneLabel }: Props) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  const Icon = copied ? Check : Copy;
  return (
    <button
      type="button"
      onClick={copy}
      className="-mr-2 flex min-h-11 shrink-0 items-center gap-1.5 rounded-[9px] px-2 text-[13px] font-semibold text-accent transition-colors hover:bg-accent/[.08]"
    >
      <Icon
        className={`${copied ? "draw-check" : ""} h-[17px] w-[17px]`}
        strokeWidth={2}
        aria-hidden
      />
      <span aria-live="polite">{copied ? doneLabel : label}</span>
    </button>
  );
}
