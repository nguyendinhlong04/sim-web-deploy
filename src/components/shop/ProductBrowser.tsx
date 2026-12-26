"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import ProductGrid from "./ProductGrid";
import { OPEN_CHAT_EVENT } from "@/lib/chat";
import { simFacts } from "@/lib/sim";
import type { ProductCardData } from "@/lib/simcard";

type Props = { products: ProductCardData[]; isSim: boolean };

/** Filter sidebar, sorting and results of one category. */
export default function ProductBrowser({ products, isSim }: Props) {
  const t = useTranslations("Products");
  const pages = useTranslations("Pages");
  const nav = useTranslations("Nav");
  const [maker, setMaker] = useState("");
  const [voice, setVoice] = useState<boolean | null>(null);
  const [sort, setSort] = useState("popular");

  const makerOf = (p: ProductCardData) =>
    isSim ? simFacts(p.name).carrier : p.brand;
  const makers = [...new Set(products.map(makerOf))].filter(
    (m): m is string => m !== null,
  );

  const shown = products.filter(
    (p) =>
      (!maker || makerOf(p) === maker) &&
      (voice === null || simFacts(p.name).voice === voice),
  );
  if (sort !== "popular") {
    const direction = sort === "priceAsc" ? 1 : -1;
    shown.sort((a, b) => direction * (a.price - b.price));
  }

  const chip = (active: boolean) =>
    `rounded-[9px] px-3 py-[7px] text-[12.5px] transition-colors ${
      active
        ? "bg-accent font-semibold text-white"
        : "bg-[#F2F4F7] font-medium text-ink-2 hover:bg-[#E9ECF1]"
    }`;
  const label =
    "font-mono text-[11px] uppercase tracking-[.12em] text-[#9AA3B2]";

  return (
    <div className="mt-9 grid items-start gap-8 lg:grid-cols-[248px_1fr] lg:gap-10">
      <aside className="flex min-w-0 flex-col gap-[26px] lg:sticky lg:top-24">
        {isSim && (
          <>
            <div>
              <div className={label}>{pages("simFilterType")}</div>
              <div className="mt-3.5 flex flex-col gap-[3px]">
                {[
                  { value: null, text: pages("simFilterAll") },
                  { value: false, text: pages("simFilterData") },
                  { value: true, text: pages("simFilterDataVoice") },
                ].map(({ value, text }) => (
                  <button
                    key={text}
                    type="button"
                    aria-pressed={voice === value}
                    onClick={() => setVoice(value)}
                    className={`flex items-center gap-2.5 rounded-[10px] px-2.5 py-[9px] text-left text-sm transition-colors ${
                      voice === value
                        ? "bg-accent/[.07] font-semibold text-accent"
                        : "font-medium text-ink-2 hover:bg-[#F4F5F8]"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        voice === value
                          ? "bg-accent"
                          : "border-[1.6px] border-[#CBD2DD]"
                      }`}
                    />
                    {text}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-px bg-line-soft" />
          </>
        )}
        {makers.length > 1 && (
          <div>
            <div className={label}>
              {isSim ? pages("simFilterCarrier") : t("filterBrand")}
            </div>
            <div className="mt-3.5 flex flex-wrap gap-[7px]">
              {["", ...makers].map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={maker === value}
                  onClick={() => setMaker(value)}
                  className={chip(maker === value)}
                >
                  {value || pages("simFilterAll")}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="relative hidden overflow-hidden rounded-[18px] bg-[#0E2450] p-[18px] lg:block">
          <div className="absolute -right-[26px] -top-[30px] h-[120px] w-[120px] rounded-full bg-[radial-gradient(circle,#5C81EC_0%,transparent_70%)] opacity-50" />
          <div className="relative">
            <div className="font-mono text-[9.5px] uppercase tracking-[.08em] text-[#87A3F1]">
              {pages("simHelpEyebrow")}
            </div>
            <h3 className="mt-2.5 text-base font-semibold leading-[1.3] text-white">
              {isSim ? pages("simHelpTitle") : t("helpTitle")}
            </h3>
            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(new CustomEvent(OPEN_CHAT_EVENT))
              }
              className="mt-3.5 inline-flex items-center gap-1.5 rounded-[10px] bg-white px-[15px] py-[9px] text-[13px] font-semibold text-[#0E2450] transition-transform hover:-translate-y-px"
            >
              {nav("contact")} →
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-soft pb-5">
          <span className="font-mono text-[13px] text-ink-2">
            {shown.length} {t("products")}
          </span>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[11px] border border-line px-3.5 py-[9px] text-[13.5px] font-semibold text-ink transition-colors hover:border-ink">
            <span className="font-medium text-ink-2">{t("sortBy")}:</span>
            <span className="relative inline-flex items-center">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="cursor-pointer appearance-none bg-transparent pr-[18px] font-semibold text-ink outline-none"
              >
                <option value="popular">{t("sortPopular")}</option>
                <option value="priceAsc">{t("sortPriceAsc")}</option>
                <option value="priceDesc">{t("sortPriceDesc")}</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-0 h-[13px] w-[13px] text-[#9AA3B2]"
                strokeWidth={2}
              />
            </span>
          </label>
        </div>
        {shown.length > 0 ? (
          <div className="mt-[26px]">
            <ProductGrid
              products={shown}
              className="grid-cols-2 lg:grid-cols-3"
            />
          </div>
        ) : (
          <div className="mt-[26px] rounded-card border border-dashed border-line p-12 text-center text-sm text-ink-3">
            {t("noProducts")}
          </div>
        )}
      </div>
    </div>
  );
}
