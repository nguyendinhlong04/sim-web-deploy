"use client";

import Link from "next/link";
import Image from "next/image";
import { ShoppingCart, Check, Smartphone } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useCartStore } from "@/lib/cart-store";
import { useCartDrawer } from "@/components/cart/CartProvider";

type Props = {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  condition: string | null;
  originalPrice: number;
  salePrice: number | null;
  discount: number | null;
  rating: number;
  ratingCount: number;
  imageUrl: string | null;
  categorySlug: string;
  locale: string;
};

const CONDITION_KEYS: Record<string, string> = {
  CU_DEP: "conditionCuDep",
  TRAY_XUOC: "conditionTrayXuoc",
  XUOC_CAN: "conditionXuocCan",
  DA_KICH_HOAT: "conditionDaKichHoat",
  DOI_BAO_HANH: "conditionDoiBaoHanh",
};

function formatPrice(n: number) {
  return "￥" + new Intl.NumberFormat("ja-JP").format(n);
}

export default function CatalogProductCard({
  id,
  slug,
  name,
  brand,
  condition,
  originalPrice,
  salePrice,
  discount,
  rating,
  ratingCount,
  imageUrl,
  categorySlug,
  locale,
}: Props) {
  const t = useTranslations("Products");
  const addItem = useCartStore((s) => s.addItem);
  const { setOpen } = useCartDrawer();
  const [added, setAdded] = useState(false);
  const price = salePrice ?? originalPrice;

  function handleAddToCart(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    addItem({
      productId: id,
      slug,
      name,
      imageUrl: imageUrl || "",
      unitPrice: price,
      type: "product",
      brand: brand || undefined,
      condition: condition || undefined,
      originalPrice,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
    setOpen(true);
  }

  return (
    <Link
      href={`/${locale}/san-pham/${categorySlug}/${slug}`}
      className="group flex flex-col overflow-hidden rounded-[20px] border border-[#ECEEF2] bg-white transition-all duration-200 hover:-translate-y-[3px] hover:border-accent/40 hover:shadow-[0_18px_36px_-22px_rgba(16,24,40,.3)]"
    >
      {/* Image area */}
      <div className="relative aspect-square overflow-hidden bg-[repeating-linear-gradient(135deg,#F1F4F8_0_10px,#F7F9FC_10px_20px)]">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Smartphone className="h-12 w-12 text-[#C2CAD6]" strokeWidth={1.3} />
          </div>
        )}

        {discount && discount > 0 && (
          <span className="absolute left-3 top-3 rounded-md bg-accent px-2 py-[3px] font-mono text-[10px] font-semibold text-white">
            -{discount}%
          </span>
        )}

        {rating > 0 && (
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-[3px] rounded-md bg-white/[.88] px-2 py-[3px] font-mono text-[10px] font-medium text-ink-2">
            <span className="text-accent">★</span>
            {rating.toFixed(1)}
          </span>
        )}

        <button
          onClick={handleAddToCart}
          className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-200 ${
            added
              ? "scale-110 border-ok bg-ok text-white opacity-100"
              : "border-[#E2E5EA] bg-white text-ink-2 opacity-0 hover:border-accent hover:bg-accent hover:text-white group-hover:opacity-100"
          }`}
          aria-label={t("addToCart")}
        >
          {added ? (
            <Check className="h-4 w-4" strokeWidth={2} />
          ) : (
            <ShoppingCart className="h-4 w-4" strokeWidth={1.6} />
          )}
        </button>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4 sm:p-[18px]">
        {brand && (
          <span className="font-mono text-[10px] uppercase tracking-[.05em] text-[#9AA3B2]">
            {brand}
          </span>
        )}

        <h3 className="mt-2 line-clamp-2 text-[15.5px] font-semibold leading-[1.3] text-ink">
          {name}
        </h3>

        {condition && (
          <span className="mt-2.5 self-start rounded-md bg-[#F2F4F7] px-[9px] py-[3px] text-[11.5px] text-[#697186]">
            {CONDITION_KEYS[condition] ? t(CONDITION_KEYS[condition]) : condition}
          </span>
        )}

        <div className="mt-auto flex flex-wrap items-baseline gap-[7px] pt-[13px]">
          <span className="text-xl font-semibold tracking-[-.02em] text-ink">
            {formatPrice(price)}
          </span>
          {salePrice && salePrice < originalPrice && (
            <span className="text-xs text-[#A6AEBB] line-through">
              {formatPrice(originalPrice)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
