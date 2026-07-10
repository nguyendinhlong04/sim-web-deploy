"use client";

import Link from "next/link";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Smartphone } from "lucide-react";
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
  imageUrl,
  provider,
  group,
  dataCapacity,
  validityDays,
  billingRate,
  promoBillingRate,
  soldCount,
}: SimProductCardProps) {
  const common = useTranslations("Common");
  const hasBillingPromo = promoBillingRate != null && billingRate != null;

  const formatPrice = (n: number) =>
    new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" }).format(n);

  return (
    <Link
      href={`/${locale}/sim-the/${slug}`}
      className="group flex flex-col overflow-hidden rounded-card border border-[#ECEEF2] bg-white transition-all duration-200 hover:-translate-y-[3px] hover:border-accent/40 hover:shadow-[0_18px_36px_-22px_rgba(16,24,40,.3)]"
    >
      {/* Image */}
      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-[repeating-linear-gradient(135deg,#F1F4F8_0_10px,#F7F9FC_10px_20px)]">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className="object-cover"
          />
        ) : (
          <Smartphone className="h-[42px] w-[42px] text-[#C2CAD6]" strokeWidth={1.3} />
        )}
        <span
          className={`absolute left-3 top-3 rounded-md px-2 py-[3px] font-mono text-[10px] font-semibold tracking-[.04em] text-white ${
            hasBillingPromo ? "bg-accent" : "bg-[#0B0F1A]"
          }`}
        >
          {hasBillingPromo ? common("sale") : common("bestSeller")}
        </span>
        <span className="absolute bottom-[11px] right-[11px] rounded-md bg-white/[.88] px-[7px] py-[3px] font-mono text-[9.5px] font-medium text-ink-2">
          {dataCapacity || group}
        </span>
      </div>

      {/* Content */}
      <div className="p-4">
        <span className="font-mono text-[9.5px] uppercase tracking-[.05em] text-accent">
          {provider} · {validityDays}d
        </span>
        <h3 className="mt-[7px] text-sm font-semibold leading-[1.3] text-ink">{name}</h3>
        {soldCount != null && (
          <div className="mt-1.5 font-mono text-[10px] text-[#9AA3B2]">
            {SOLD_LABELS[locale] ?? SOLD_LABELS.en}:{" "}
            {new Intl.NumberFormat(NUMBER_LOCALE_MAP[locale] ?? "en-US").format(soldCount)}
          </div>
        )}
        {billingRate != null && (
          <div className="mt-[11px] flex flex-wrap items-baseline gap-[5px]">
            {hasBillingPromo ? (
              <>
                <span className="text-[17px] font-semibold tracking-[-.02em] text-ink">
                  {formatPrice(promoBillingRate!)}
                </span>
                <span className="text-[11px] text-[#A6AEBB]">{common("perMonth")}</span>
                <span className="text-[11px] text-[#A6AEBB] line-through">{formatPrice(billingRate)}</span>
              </>
            ) : (
              <>
                <span className="text-[17px] font-semibold tracking-[-.02em] text-ink">
                  {formatPrice(billingRate)}
                </span>
                <span className="text-[11px] text-[#A6AEBB]">{common("perMonth")}</span>
              </>
            )}
          </div>
        )}
      </div>
    </Link>
  );
}
