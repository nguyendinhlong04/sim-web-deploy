"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { descriptionBlocks, type DescriptionBlock } from "@/lib/description";

const STYLES = {
  heading: "text-[15px] font-semibold text-ink",
  text: "mt-2.5 text-ink-2 first:mt-0",
  item: "relative mt-2 pl-5 text-ink-2 before:absolute before:left-0.5 before:top-[.62em] before:h-1.5 before:w-1.5 before:rounded-full before:bg-accent/50",
};

/** Long descriptions start folded on phones; larger screens have the room. */
export default function ProductDescription({ text }: { text: string }) {
  const t = useTranslations("Products");
  const [open, setOpen] = useState(false);
  const long = text.length > 500;
  // Headed sections sit in two columns on wide screens.
  const sections: DescriptionBlock[][] = [];
  for (const block of descriptionBlocks(text)) {
    if (block.type === "heading" || sections.length === 0) sections.push([]);
    sections[sections.length - 1].push(block);
  }
  const folded = long && !open;

  return (
    <section className="overflow-hidden rounded-[18px] border border-[#E7EBF4] bg-white lg:rounded-[24px]">
      <h2 className="border-b border-line-soft px-5 py-4 text-lg font-semibold tracking-[-.02em] text-ink lg:border-0 lg:px-8 lg:pb-0 lg:pt-7 lg:text-[22px]">
        {t("description")}
      </h2>
      <div className="relative">
        <div
          className={`break-words px-5 py-4 text-sm leading-[1.7] lg:max-h-none lg:px-8 lg:pb-2 lg:pt-5 lg:text-[15px] ${sections.length > 1 ? "lg:columns-2 lg:gap-12" : ""} ${folded ? "max-h-80 overflow-hidden" : ""}`}
        >
          {sections.map((blocks, i) => (
            <div
              key={i}
              className="mt-5 first:mt-0 lg:mt-0 lg:break-inside-avoid lg:pb-6"
            >
              {blocks.map((block, j) =>
                block.type === "heading" ? (
                  <h3 key={j} className={STYLES.heading}>
                    {block.text}
                  </h3>
                ) : (
                  <p key={j} className={STYLES[block.type]}>
                    {block.text}
                  </p>
                ),
              )}
            </div>
          ))}
        </div>
        {folded && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white to-transparent lg:hidden" />
        )}
      </div>
      {long && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex w-full items-center justify-center gap-1 border-t border-line-soft py-3 text-sm font-semibold text-accent transition hover:bg-accent/5 lg:hidden"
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
