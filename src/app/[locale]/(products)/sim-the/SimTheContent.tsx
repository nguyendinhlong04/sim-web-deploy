"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ChevronDown, Smartphone, X } from "lucide-react";
import StructuredData from "@/components/seo/StructuredData";
import AddToCartButton from "@/components/cart/AddToCartButton";
import { SOLD_LABELS, NUMBER_LOCALE_MAP } from "@/lib/sold-labels";

const GROUPS = [
  { value: "", label: "all" },
  { value: "POCKET", label: "pocket" },
  { value: "DATA", label: "data" },
  { value: "DATA_VOICE", label: "dataVoice" },
  { value: "HOME_WIFI", label: "homeWifi" },
];
const PROVIDERS = [
  { value: "", label: "all" },
  { value: "SOFTBANK", label: "Softbank" },
  { value: "DOCOMO", label: "Docomo" },
  { value: "RAKUTEN", label: "Rakuten" },
  { value: "AU", label: "Au" },
  { value: "UQ", label: "UQ" },
];

export type SimProduct = {
  id: string;
  slug: string;
  group: string;
  provider: string;
  dataCapacity: string;
  validityDays: number;
  sellingPrice: number | null;
  promoSellingPrice: number | null;
  billingRate: number | null;
  promoBillingRate: number | null;
  nextBillingDate: string | null;
  soldCount?: number;
  translations: { name: string; subtitle: string }[];
  media: { url: string; type: string }[];
};

export default function SimTheContent({ products: allProducts }: { products: SimProduct[] }) {
  const t = useTranslations("Pages");
  const common = useTranslations("Common");
  const nav = useTranslations("Nav");
  const prod = useTranslations("Products");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const [filterGroup, setFilterGroup] = useState("");
  const [filterProvider, setFilterProvider] = useState("");
  const [filterDataCapacity, setFilterDataCapacity] = useState("");
  const [sortBy, setSortBy] = useState("popular");

  // Initialize filters from the URL after mount instead of useSearchParams():
  // on a statically rendered page, useSearchParams() would bail the whole
  // tree out to client-side rendering, stripping the product list from the
  // prerendered HTML.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const group = params.get("group");
    const provider = params.get("provider");
    const dataCapacity = params.get("dataCapacity");
    if (group) setFilterGroup(group);
    if (provider) setFilterProvider(provider);
    if (dataCapacity) setFilterDataCapacity(dataCapacity);
  }, []);

  const updateURL = useCallback((group: string, provider: string, dataCapacity: string) => {
    const params = new URLSearchParams();
    if (group) params.set("group", group);
    if (provider) params.set("provider", provider);
    if (dataCapacity) params.set("dataCapacity", dataCapacity);
    const qs = params.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  }, [router, pathname]);

  const handleGroupChange = (value: string) => {
    setFilterGroup(value);
    updateURL(value, filterProvider, filterDataCapacity);
  };
  const handleProviderChange = (value: string) => {
    setFilterProvider(value);
    updateURL(filterGroup, value, filterDataCapacity);
  };
  const handleDataCapacityChange = (value: string) => {
    const next = filterDataCapacity === value ? "" : value;
    setFilterDataCapacity(next);
    updateURL(filterGroup, filterProvider, next);
  };

  const products = useMemo(() => {
    const list = allProducts.filter((p) => {
      if (filterGroup && p.group !== filterGroup) return false;
      if (filterProvider && p.provider !== filterProvider) return false;
      if (filterDataCapacity && p.dataCapacity !== filterDataCapacity) return false;
      return true;
    });
    if (sortBy === "priceAsc" || sortBy === "priceDesc") {
      const price = (p: SimProduct) =>
        p.promoBillingRate ?? p.billingRate ?? p.promoSellingPrice ?? p.sellingPrice ?? Number.MAX_SAFE_INTEGER;
      list.sort((a, b) => (sortBy === "priceAsc" ? price(a) - price(b) : price(b) - price(a)));
    }
    return list;
  }, [allProducts, filterGroup, filterProvider, filterDataCapacity, sortBy]);

  const getName = (p: SimProduct) => p.translations[0]?.name ?? p.slug;
  const getThumb = (p: SimProduct) => p.media.find((m) => m.type === "IMAGE")?.url;
  const hasBillingPromo = (p: SimProduct) =>
    p.promoBillingRate != null && p.billingRate != null;

  const formatPrice = (n: number) =>
    new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" }).format(n);

  const groupLabel = (label: string) =>
    label === "all"
      ? t("simFilterAll")
      : label === "pocket"
        ? t("simFilterPocket")
        : label === "data"
          ? t("simFilterData")
          : label === "dataVoice"
            ? t("simFilterDataVoice")
            : t("simFilterHomeWifi");

  return (
    <section>
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: t("sim"),
          description: t("simDesc"),
          numberOfItems: products.length,
        }}
      />

      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 font-mono text-[11.5px] text-[#A6AEBB]">
        <Link href={`/${locale}`} className="transition-colors hover:text-ink-2">
          {nav("home")}
        </Link>
        <span>/</span>
        <span className="text-ink-2">{nav("sim")}</span>
      </nav>

      {/* Page header */}
      <div className="mt-5">
        <div className="font-mono text-xs uppercase tracking-[.16em] text-accent">{t("simEyebrow")}</div>
        <h1 className="mt-3 text-[32px] font-semibold leading-[1.15] tracking-[-.03em] text-ink sm:text-[40px]">
          {t("sim")}
        </h1>
        <p className="mt-3 max-w-[600px] text-base leading-[1.6] text-ink-2">{t("simDesc")}</p>
      </div>

      {/* Sidebar + results */}
      <div className="mt-9 grid items-start gap-10 lg:grid-cols-[248px_1fr]">
        {/* Sidebar */}
        <aside className="flex flex-col gap-[26px] lg:sticky lg:top-24">
          {/* Plan type */}
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[.12em] text-[#9AA3B2]">
              {t("simFilterType")}
            </div>
            <div className="mt-3.5 flex flex-col gap-[3px]">
              {GROUPS.map((g) => {
                const active = filterGroup === g.value;
                return (
                  <button
                    key={g.value}
                    type="button"
                    onClick={() => handleGroupChange(g.value)}
                    className={`flex items-center gap-2.5 rounded-[10px] px-2.5 py-[9px] text-left text-sm transition-colors ${
                      active
                        ? "bg-accent/[.07] font-semibold text-accent"
                        : "font-medium text-ink-2 hover:bg-[#F4F5F8]"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 flex-shrink-0 rounded-full ${
                        active ? "bg-accent" : "border-[1.6px] border-[#CBD2DD]"
                      }`}
                    />
                    {groupLabel(g.label)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="h-px bg-line-soft" />

          {/* Carrier */}
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[.12em] text-[#9AA3B2]">
              {t("simFilterCarrier")}
            </div>
            <div className="mt-3.5 flex flex-wrap gap-[7px]">
              {PROVIDERS.map((p) => {
                const active = filterProvider === p.value;
                return (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => handleProviderChange(p.value)}
                    className={`rounded-[9px] px-3 py-[7px] text-[12.5px] transition-colors ${
                      active
                        ? "bg-accent font-semibold text-white"
                        : "bg-[#F2F4F7] font-medium text-ink-2 hover:bg-[#E9ECF1]"
                    }`}
                  >
                    {p.value === "" ? t("simFilterAll") : p.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="hidden h-px bg-line-soft lg:block" />

          {/* Help card */}
          <div className="relative hidden overflow-hidden rounded-[18px] bg-[#0B0F1A] p-[18px] lg:block">
            <div className="absolute -right-[26px] -top-[30px] h-[120px] w-[120px] rounded-full bg-[radial-gradient(circle,#5C81EC_0%,transparent_70%)] opacity-50" />
            <div className="relative">
              <div className="font-mono text-[9.5px] uppercase tracking-[.08em] text-[#87A3F1]">
                {t("simHelpEyebrow")}
              </div>
              <h3 className="mt-2.5 text-base font-semibold leading-[1.3] text-white">{t("simHelpTitle")}</h3>
              <Link
                href={`/${locale}/lien-he`}
                className="mt-3.5 inline-flex items-center gap-1.5 rounded-[10px] bg-white px-[15px] py-[9px] text-[13px] font-semibold text-[#0B0F1A] transition-transform hover:-translate-y-px"
              >
                {nav("contact")} →
              </Link>
            </div>
          </div>
        </aside>

        {/* Results */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-soft pb-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-[13px] text-ink-2">
                {products.length} {prod("products")}
              </span>
              {filterDataCapacity && (
                <button
                  type="button"
                  onClick={() => handleDataCapacityChange(filterDataCapacity)}
                  className="inline-flex items-center gap-1.5 rounded-[9px] bg-[#0B0F1A] px-2.5 py-[5px] font-mono text-[11px] font-semibold text-white transition-opacity hover:opacity-80"
                >
                  {filterDataCapacity}
                  <X className="h-3 w-3" strokeWidth={2.5} />
                </button>
              )}
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[11px] border border-line px-3.5 py-[9px] text-[13.5px] font-semibold text-ink transition-colors hover:border-ink">
              <span className="font-medium text-ink-2">{prod("sortBy")}:</span>
              <span className="relative inline-flex items-center">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="cursor-pointer appearance-none bg-transparent pr-[18px] text-[13.5px] font-semibold text-ink outline-none"
                >
                  <option value="popular">{prod("sortPopular")}</option>
                  <option value="priceAsc">{prod("sortPriceAsc")}</option>
                  <option value="priceDesc">{prod("sortPriceDesc")}</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-0 h-[13px] w-[13px] text-[#9AA3B2]" strokeWidth={2} />
              </span>
            </label>
          </div>

          {products.length === 0 ? (
            <div className="mt-[26px] rounded-card border border-dashed border-line p-12 text-center text-sm text-ink-3">
              {t("noProductsAvailable")}
            </div>
          ) : (
            <div className="mt-[26px] grid gap-[22px] sm:grid-cols-2 lg:grid-cols-3">
              {products.map((p) => (
                <Link
                  key={p.id}
                  href={`/${locale}/sim-the/${p.slug}`}
                  className="group flex flex-col overflow-hidden rounded-card border border-[#ECEEF2] bg-white transition-all duration-200 hover:-translate-y-[3px] hover:border-accent/40 hover:shadow-[0_18px_36px_-22px_rgba(16,24,40,.3)]"
                >
                  {/* Image */}
                  <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-[repeating-linear-gradient(135deg,#F1F4F8_0_10px,#F7F9FC_10px_20px)]">
                    {getThumb(p) ? (
                      <Image
                        src={getThumb(p)!}
                        alt={getName(p)}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover"
                      />
                    ) : (
                      <Smartphone className="h-[46px] w-[46px] text-[#C2CAD6]" strokeWidth={1.3} />
                    )}
                    <span
                      className={`absolute left-3 top-3 rounded-md px-2 py-[3px] font-mono text-[10px] font-semibold tracking-[.04em] text-white ${
                        hasBillingPromo(p) ? "bg-accent" : "bg-[#0B0F1A]"
                      }`}
                    >
                      {hasBillingPromo(p) ? common("sale") : common("bestSeller")}
                    </span>
                    <span className="absolute bottom-3 right-3 rounded-md bg-white/[.88] px-2 py-[3px] font-mono text-[10px] font-medium text-ink-2">
                      {p.dataCapacity || p.group}
                    </span>
                    <div className="absolute right-3 top-3 opacity-0 transition-opacity group-hover:opacity-100">
                      <AddToCartButton
                        variant="icon"
                        product={{
                          type: "sim",
                          productId: p.id,
                          slug: p.slug,
                          name: getName(p),
                          imageUrl: getThumb(p) ?? "",
                          provider: p.provider,
                          group: p.group,
                          dataCapacity: p.dataCapacity,
                          validityDays: p.validityDays,
                          unitPrice: hasBillingPromo(p)
                            ? p.promoSellingPrice ?? p.sellingPrice ?? 0
                            : p.sellingPrice ?? 0,
                          monthlyRate: hasBillingPromo(p)
                            ? p.promoBillingRate!
                            : p.billingRate,
                          nextBillingDate: p.nextBillingDate,
                        }}
                      />
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-[18px]">
                    <span className="font-mono text-[10px] uppercase tracking-[.05em] text-accent">
                      {p.provider} · {p.validityDays}d
                    </span>
                    <h3 className="mt-2 text-[15.5px] font-semibold leading-[1.3] text-ink">{getName(p)}</h3>
                    {p.soldCount != null && (
                      <div className="mt-[7px] font-mono text-[10.5px] text-[#9AA3B2]">
                        {SOLD_LABELS[locale] ?? SOLD_LABELS.en}:{" "}
                        {new Intl.NumberFormat(NUMBER_LOCALE_MAP[locale] ?? "en-US").format(p.soldCount)}
                      </div>
                    )}
                    {p.billingRate != null && (
                      <div className="mt-[13px] flex flex-wrap items-baseline gap-1.5">
                        {hasBillingPromo(p) ? (
                          <>
                            <span className="text-xl font-semibold tracking-[-.02em] text-ink">
                              {formatPrice(p.promoBillingRate!)}
                            </span>
                            <span className="text-xs text-[#A6AEBB]">{common("perMonth")}</span>
                            <span className="text-xs text-[#A6AEBB] line-through">
                              {formatPrice(p.billingRate)}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-xl font-semibold tracking-[-.02em] text-ink">
                              {formatPrice(p.billingRate)}
                            </span>
                            <span className="text-xs text-[#A6AEBB]">{common("perMonth")}</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
