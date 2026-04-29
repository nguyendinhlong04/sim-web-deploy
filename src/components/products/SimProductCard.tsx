"use client";

import Link from "next/link";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { getPricingLabels } from "@/lib/pricing-labels";
import { SOLD_LABELS, NUMBER_LOCALE_MAP } from "@/lib/sold-labels";

type SimProductCardProps = {
  slug: string;
  locale: string;
  name: string;
  subtitle: string;
  imageUrl?: string;
  provider: string;
  group: string;
  dataCapacity: string;
  validityDays: number;
  sellingPrice: number | null;
  promoSellingPrice: number | null;
  billingRate: number | null;
  promoBillingRate: number | null;
  nextBillingDate: string | null;
  soldCount?: number;
  daysLabel: string;
  promoLabel: string;
  ctaLabel: string;
};

export default function SimProductCard({
  slug,
  locale,
  name,
  subtitle,
  imageUrl,
  provider,
  group,
  dataCapacity,
  validityDays,
  billingRate,
  promoBillingRate,
  nextBillingDate,
  soldCount,
}: SimProductCardProps) {
  const common = useTranslations("Common");
  const hasBillingPromo = promoBillingRate != null && billingRate != null;
  const pl = getPricingLabels(locale);

  const formatPrice = (n: number) =>
    new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" }).format(n);

  const discountPercent =
    hasBillingPromo && billingRate > 0
      ? Math.round((1 - promoBillingRate / billingRate) * 100)
      : 0;

  return (
    <Link
      href={`/${locale}/sim-the/${slug}`}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-gray-300"
    >
      {/* Image */}
      <div className="relative aspect-[4/3] overflow-hidden bg-white">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-gray-400">
            {common("noImage")}
          </div>
        )}
        {hasBillingPromo && (
          <span className="absolute left-0 top-2 rounded-r-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm lg:text-[9px]">
            {common("sale")}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="p-3 lg:p-2.5">
        <div className="mb-1.5 flex flex-wrap items-center gap-1">
          <span className="rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-medium text-purple-700 lg:text-[9px]">
            {provider}
          </span>
          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 lg:text-[9px]">
            {dataCapacity || group}
          </span>
          <span className="text-[10px] text-gray-400 lg:text-[9px]">{validityDays}d</span>
        </div>
        <h3 className="text-sm font-semibold leading-snug text-gray-900 lg:text-xs">{name}</h3>
        {(subtitle || soldCount != null) && (
          <div className="mt-0.5 flex flex-wrap items-center justify-between gap-x-1.5 gap-y-0.5">
            {subtitle ? (
              <p className="text-xs text-gray-500 lg:text-[11px]">{subtitle}</p>
            ) : (
              <span />
            )}
            {soldCount != null && (
              <span className="inline-flex items-center whitespace-nowrap text-[10px] font-semibold text-amber-700 lg:text-[9px]">
                {SOLD_LABELS[locale] ?? SOLD_LABELS.en}:{" "}
                {new Intl.NumberFormat(NUMBER_LOCALE_MAP[locale] ?? "en-US").format(soldCount)}
              </span>
            )}
          </div>
        )}

        {/* Monthly fee (billing rate) */}
        {billingRate != null && (
          <div className="mt-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-500 lg:text-[9px]">
              {pl.monthlyShort}
            </p>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-1.5">
              {hasBillingPromo ? (
                <>
                  <span className="text-base font-bold text-indigo-700 lg:text-sm">
                    {formatPrice(promoBillingRate)}
                  </span>
                  <span className="text-xs text-gray-400 line-through lg:text-[11px]">
                    {formatPrice(billingRate)}
                  </span>
                  {discountPercent > 0 && (
                    <span className="rounded bg-red-100 px-1 py-0.5 text-[10px] font-semibold text-red-600 lg:text-[9px]">
                      -{discountPercent}%
                    </span>
                  )}
                </>
              ) : (
                <span className="text-base font-bold text-gray-900 lg:text-sm">
                  {formatPrice(billingRate)}
                </span>
              )}
            </div>
          </div>
        )}

      </div>
    </Link>
  );
}
