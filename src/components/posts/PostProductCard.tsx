"use client";

import Image from "next/image";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";

type PostProductCardProps = {
  name: string;
  slug: string;
  imageUrl?: string;
  originalPrice: number;
  salePrice?: number | null;
  locale: string;
  categorySlug?: string;
};

export default function PostProductCard({
  name,
  slug,
  imageUrl,
  originalPrice,
  salePrice,
  locale,
  categorySlug,
}: PostProductCardProps) {
  const common = useTranslations("Common");
  const productUrl = categorySlug
    ? `/${locale}/san-pham/${categorySlug}/${slug}`
    : `/${locale}/san-pham`;

  return (
    <Link
      href={productUrl}
      className="group w-48 flex-shrink-0 overflow-hidden rounded-[16px] border border-[#ECEEF2] bg-white transition-all duration-200 hover:-translate-y-[3px] hover:border-accent/40 hover:shadow-[0_18px_36px_-22px_rgba(16,24,40,.3)] md:w-56"
    >
      <div className="relative aspect-square overflow-hidden bg-[repeating-linear-gradient(135deg,#F1F4F8_0_10px,#F7F9FC_10px_20px)]">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={name}
            fill
            sizes="224px"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center font-mono text-[9px] uppercase tracking-[.12em] text-[#AAB2C0]">
            {common("noImage")}
          </div>
        )}
      </div>
      <div className="p-3">
        <h4 className="text-sm font-medium leading-snug text-ink line-clamp-2 transition-colors group-hover:text-accent">
          {name}
        </h4>
        <div className="mt-1.5 flex items-center gap-2">
          {salePrice ? (
            <>
              <span className="text-sm font-semibold text-danger">
                ¥{salePrice.toLocaleString()}
              </span>
              <span className="text-xs text-ink-3 line-through">
                ¥{originalPrice.toLocaleString()}
              </span>
            </>
          ) : (
            <span className="text-sm font-semibold text-ink">
              ¥{originalPrice.toLocaleString()}
            </span>
          )}
        </div>
        <div className="mt-2 flex items-center gap-1 font-mono text-[10.5px] font-semibold uppercase tracking-[.06em] text-accent">
          {common("view")} <ExternalLink size={10} />
        </div>
      </div>
    </Link>
  );
}
