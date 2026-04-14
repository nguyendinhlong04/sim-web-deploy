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
      className="group flex-shrink-0 w-48 md:w-56 overflow-hidden rounded-lg border border-gray-100 bg-white shadow-sm transition hover:shadow-md"
    >
      <div className="relative aspect-square overflow-hidden bg-gray-50">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={name}
            fill
            sizes="224px"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-gray-300 text-sm">
            {common("noImage")}
          </div>
        )}
      </div>
      <div className="p-3">
        <h4 className="text-sm font-medium text-gray-900 line-clamp-2 group-hover:text-blue-600 transition-colors">
          {name}
        </h4>
        <div className="mt-1.5 flex items-center gap-2">
          {salePrice ? (
            <>
              <span className="text-sm font-bold text-red-600">
                ¥{salePrice.toLocaleString()}
              </span>
              <span className="text-xs text-gray-400 line-through">
                ¥{originalPrice.toLocaleString()}
              </span>
            </>
          ) : (
            <span className="text-sm font-bold text-gray-900">
              ¥{originalPrice.toLocaleString()}
            </span>
          )}
        </div>
        <div className="mt-2 flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-blue-600">
          {common("view")} <ExternalLink size={10} />
        </div>
      </div>
    </Link>
  );
}
