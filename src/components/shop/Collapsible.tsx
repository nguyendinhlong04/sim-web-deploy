"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";

type Props = { title: string; text: string };

/** Staff write descriptions as plain text; line breaks carry the layout. */
export default function Collapsible({ title, text }: Props) {
  const t = useTranslations("Products");
  const [open, setOpen] = useState(false);
  const long = text.length > 500;

  return (
    <section className="overflow-hidden rounded-[18px] border border-[#ECEEF2] bg-white">
      <h2 className="border-b border-line-soft px-5 py-4 text-lg font-semibold tracking-[-.02em] text-ink">
        {title}
      </h2>
      <div className="relative">
        <p
          className={`whitespace-pre-line break-words px-5 py-4 text-sm leading-[1.7] text-ink-2 ${long && !open ? "max-h-80 overflow-hidden" : ""}`}
        >
          {text}
        </p>
        {long && !open && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white to-transparent" />
        )}
      </div>
      {long && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex w-full items-center justify-center gap-1 border-t border-line-soft py-3 text-sm font-semibold text-accent transition hover:bg-accent/5"
        >
          {t(open ? "collapse" : "readMore")}
          <ChevronDown
            className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
            strokeWidth={2}
          />
        </button>
      )}
    </section>
  );
}
