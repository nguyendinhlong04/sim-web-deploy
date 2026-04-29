"use client";

import { useState, useCallback, useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import StructuredData from "@/components/seo/StructuredData";
import { getPricingLabels } from "@/lib/pricing-labels";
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
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [filterGroup, setFilterGroup] = useState(searchParams.get("group") ?? "");
  const [filterProvider, setFilterProvider] = useState(searchParams.get("provider") ?? "");
  const [filterDataCapacity, setFilterDataCapacity] = useState(searchParams.get("dataCapacity") ?? "");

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
    return allProducts.filter((p) => {
      if (filterGroup && p.group !== filterGroup) return false;
      if (filterProvider && p.provider !== filterProvider) return false;
      if (filterDataCapacity && p.dataCapacity !== filterDataCapacity) return false;
      return true;
    });
  }, [allProducts, filterGroup, filterProvider, filterDataCapacity]);

  const getName = (p: SimProduct) => p.translations[0]?.name ?? p.slug;
  const getSubtitle = (p: SimProduct) => p.translations[0]?.subtitle ?? "";
  const getThumb = (p: SimProduct) => p.media.find((m) => m.type === "IMAGE")?.url;
  const hasBillingPromo = (p: SimProduct) =>
    p.promoBillingRate != null && p.billingRate != null;

  const formatPrice = (n: number) =>
    new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" }).format(n);

  const pl = getPricingLabels(locale);

  return (
    <section className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold text-gray-900">{t("sim")}</h1>
        <p className="mt-2 text-base text-gray-600">{t("simDesc")}</p>
      </div>

      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: t("sim"),
          description: t("simDesc"),
          numberOfItems: products.length,
        }}
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-lg border border-gray-200 bg-white p-1">
          {GROUPS.map((g) => (
            <button
              key={g.value}
              type="button"
              onClick={() => handleGroupChange(g.value)}
              className={`rounded-md px-3 py-1.5 text-sm transition ${
                filterGroup === g.value
                  ? "bg-blue-600 text-white"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              {g.label === "all"
                ? t("simFilterAll")
                : g.label === "pocket"
                  ? t("simFilterPocket")
                  : g.label === "data"
                    ? t("simFilterData")
                    : g.label === "dataVoice"
                      ? t("simFilterDataVoice")
                      : t("simFilterHomeWifi")}
            </button>
          ))}
        </div>
        <select
          className="rounded-md border border-gray-200 bg-white px-3 py-2 text-sm"
          value={filterProvider}
          onChange={(e) => handleProviderChange(e.target.value)}
        >
          {PROVIDERS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.value === "" ? t("simAllProviders") : p.label}
            </option>
          ))}
        </select>

        {filterDataCapacity && (
          <button
            type="button"
            onClick={() => handleDataCapacityChange(filterDataCapacity)}
            className="flex items-center gap-1.5 rounded-full bg-gray-800 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-gray-700"
          >
            {filterDataCapacity}
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Product Grid */}
      {products.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 p-12 text-center text-sm text-gray-500">
          {t("noProductsAvailable")}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5 lg:gap-5">
          {products.map((p) => (
            <Link
              key={p.id}
              href={`/${locale}/sim-the/${p.slug}`}
              className="group overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:border-purple-300 hover:ring-2 hover:ring-purple-100"
            >
              {/* Image */}
              <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
                {getThumb(p) ? (
                  <Image
                    src={getThumb(p)!}
                    alt={getName(p)}
                    fill
                    sizes="(max-width: 640px) 50vw, 20vw"
                    className="object-cover transition group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-gray-400">
                    {common("noImage")}
                  </div>
                )}
                {hasBillingPromo(p) && (
                  <span className="absolute left-0 top-2 rounded-r-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm lg:text-[9px]">
                    {common("sale")}
                  </span>
                )}
                <div className="absolute bottom-2 right-2 opacity-0 transition-opacity group-hover:opacity-100">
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
              <div className="p-3 lg:p-2.5">
                <div className="mb-1.5 flex flex-wrap items-center gap-1">
                  <span className="rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-medium text-purple-700 lg:text-[9px]">
                    {p.provider}
                  </span>
                  <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 lg:text-[9px]">
                    {p.dataCapacity || p.group}
                  </span>
                  <span className="text-[10px] text-gray-400 lg:text-[9px]">{p.validityDays}d</span>
                </div>
                <h3 className="text-sm font-semibold leading-snug text-gray-900 lg:text-xs">{getName(p)}</h3>
                {(getSubtitle(p) || p.soldCount != null) && (
                  <div className="mt-0.5 flex flex-wrap items-center justify-between gap-x-1.5 gap-y-0.5">
                    {getSubtitle(p) ? (
                      <p className="text-xs text-gray-500 lg:text-[11px]">{getSubtitle(p)}</p>
                    ) : (
                      <span />
                    )}
                    {p.soldCount != null && (
                      <span className="inline-flex items-center whitespace-nowrap text-[10px] font-semibold text-amber-700 lg:text-[9px]">
                        {SOLD_LABELS[locale] ?? SOLD_LABELS.en}:{" "}
                        {new Intl.NumberFormat(NUMBER_LOCALE_MAP[locale] ?? "en-US").format(p.soldCount)}
                      </span>
                    )}
                  </div>
                )}
                {p.billingRate != null && (
                  <div className="mt-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-500 lg:text-[9px]">
                      {pl.monthlyShort}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-baseline gap-1.5">
                      {hasBillingPromo(p) ? (
                        <>
                          <span className="text-base font-bold text-indigo-700 lg:text-sm">
                            {formatPrice(p.promoBillingRate!)}
                          </span>
                          <span className="text-xs text-gray-400 line-through lg:text-[11px]">
                            {formatPrice(p.billingRate)}
                          </span>
                          {p.billingRate > 0 && (
                            <span className="rounded bg-red-100 px-1 py-0.5 text-[10px] font-semibold text-red-600 lg:text-[9px]">
                              -{Math.round((1 - p.promoBillingRate! / p.billingRate) * 100)}%
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-base font-bold text-gray-900 lg:text-sm">
                          {formatPrice(p.billingRate)}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
