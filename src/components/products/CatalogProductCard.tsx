"use client";

import Link from "next/link";
import { Star, ShoppingCart, Check } from "lucide-react";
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
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-gray-200"
    >
      {/* Image area */}
      <div className="relative aspect-square overflow-hidden bg-white">
        {imageUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={imageUrl}
            alt={name}
            className="h-full w-full object-contain p-3 transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gray-50 text-gray-200">
            <ShoppingCart className="h-10 w-10" />
          </div>
        )}

        {discount && discount > 0 && (
          <span className="absolute left-0 top-3 rounded-r-full bg-red-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
            -{discount}%
          </span>
        )}

        {condition && (
          <span className="absolute right-2 top-2 rounded-md bg-orange-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
            {CONDITION_KEYS[condition] ? t(CONDITION_KEYS[condition]) : condition}
          </span>
        )}

        <button
          onClick={handleAddToCart}
          className={`absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full shadow-lg transition-all duration-200 ${
            added
              ? "scale-110 bg-green-500 text-white opacity-100"
              : "bg-white text-gray-600 opacity-0 hover:bg-red-500 hover:text-white group-hover:opacity-100"
          }`}
          aria-label={t("addToCart")}
        >
          {added ? (
            <Check className="h-4 w-4" />
          ) : (
            <ShoppingCart className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col px-3 pb-3 pt-2">
        {brand && (
          <span className="mb-1 text-[11px] font-medium uppercase tracking-wide text-gray-400">
            {brand}
          </span>
        )}

        <h3 className="mb-2 line-clamp-2 text-[13px] font-semibold leading-snug text-gray-900">
          {name}
        </h3>

        <div className="mt-auto">
          <div className="flex items-baseline gap-1.5">
            <span className="text-base font-bold text-red-600">
              {formatPrice(price)}
            </span>
            {salePrice && salePrice < originalPrice && (
              <span className="text-[11px] text-gray-400 line-through">
                {formatPrice(originalPrice)}
              </span>
            )}
          </div>

          {salePrice && (
            <div className="mt-1.5 inline-block rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-600">
              {t("installment")}
            </div>
          )}
        </div>

        {rating > 0 && (
          <div className="mt-2 flex items-center gap-1 border-t border-gray-50 pt-2">
            <div className="flex">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`h-3 w-3 ${
                    s <= Math.round(rating)
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-gray-200"
                  }`}
                />
              ))}
            </div>
            {ratingCount > 0 && (
              <span className="text-[10px] text-gray-400">
                ({ratingCount})
              </span>
            )}
          </div>
        )}
      </div>
    </Link>
  );
}
