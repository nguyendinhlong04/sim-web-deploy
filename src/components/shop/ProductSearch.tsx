"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import ProductGrid from "./ProductGrid";
import { categoryPath } from "@/lib/format";
import { apiLang, type Category, type ProductCardData } from "@/lib/simcard";

/** Longest query the API accepts. */
const MAX_LENGTH = 100;

type Result = { query: string; items: ProductCardData[] | "error" };

/** SimCard does the matching, so results are the same as in the app. */
export default function ProductSearch({
  categories,
}: {
  categories: Category[];
}) {
  const t = useTranslations("Shop");
  const products = useTranslations("Products");
  const locale = useLocale();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const query = text.trim();

  // The words are kept in the address, so going back from a product or sharing
  // the page brings the results back.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q") ?? "";
    setText(q.slice(0, MAX_LENGTH));
    input.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!query) {
      setResult(null);
      return;
    }
    const request = new AbortController();
    const timer = setTimeout(async () => {
      window.history.replaceState(
        window.history.state,
        "",
        `?${new URLSearchParams({ q: query })}`,
      );
      const params = new URLSearchParams({
        q: query,
        size: "50",
        lang: apiLang(locale),
      });
      try {
        const res = await fetch(`/api/simcard/catalog/products?${params}`, {
          signal: request.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const { items } = await res.json();
        setResult({ query, items });
      } catch {
        if (!request.signal.aborted) setResult({ query, items: "error" });
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [query, locale]);

  const items = result?.items;

  return (
    <>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          input.current?.blur();
        }}
        className="mt-6 flex h-[52px] items-center gap-3 rounded-[13px] border border-line bg-white px-4 transition-colors focus-within:border-accent"
      >
        <Search className="h-5 w-5 shrink-0 text-ink-3" strokeWidth={2} />
        <input
          ref={input}
          value={text}
          type="search"
          onChange={(e) => {
            setText(e.target.value);
            if (!e.target.value.trim()) {
              window.history.replaceState(
                window.history.state,
                "",
                window.location.pathname,
              );
            }
          }}
          maxLength={MAX_LENGTH}
          enterKeyHint="search"
          autoComplete="off"
          aria-label={t("search")}
          placeholder={t("searchPlaceholder")}
          className="h-full min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-[#7A8494]"
        />
      </form>

      <div aria-live="polite" className="mt-4 text-sm leading-[1.6] text-ink-2">
        {!query
          ? t("searchHint")
          : items === "error"
            ? t("tryAgain")
            : items && items.length === 0
              ? `${t("searchNone", { query: result!.query })} ${t("searchTips")}`
              : items
                ? `${items.length} ${products("products")}`
                : " "}
      </div>

      {Array.isArray(items) && items.length > 0 ? (
        <div className="mt-6">
          <ProductGrid products={items} />
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap gap-2.5">
          {categories.map((category) => (
            <Link
              key={category.key}
              href={categoryPath(locale, category.key)}
              prefetch={false}
              className="rounded-[11px] border border-line bg-white px-4 py-[11px] text-[13.5px] font-medium text-ink-2 transition-colors hover:border-ink"
            >
              {category.name}
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
