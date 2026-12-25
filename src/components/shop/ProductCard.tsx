import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ImageOff, Star, Wifi, Zap } from "lucide-react";
import FlashNote from "./FlashNote";
import Price from "./Price";
import ShopImage from "./ShopImage";
import { productPath, yen } from "@/lib/format";
import type { ProductCardData } from "@/lib/simcard";

export default function ProductCard({ product }: { product: ProductCardData }) {
  const t = useTranslations("Shop");
  const locale = useLocale();
  const soldOut = product.inStock === false;
  const plans = product.planSummary;
  // Some electricity and fibre plans have no photo in SimCard.
  const Placeholder =
    { electricity: Zap, fixed_broadband: Wifi }[product.categoryKey] ?? ImageOff;

  return (
    <Link
      href={productPath(locale, product)}
      prefetch={false}
      className={`flex flex-col overflow-hidden rounded-card border border-line bg-surface transition-shadow hover:shadow-pop ${soldOut ? "opacity-60" : ""}`}
    >
      <div className="relative aspect-square bg-white">
        {!product.imageUrl && (
          <span className="grid h-full place-items-center bg-accent/5 text-accent">
            <Placeholder size={44} strokeWidth={1.5} />
          </span>
        )}
        {product.imageUrl && (
          <ShopImage
            src={product.imageUrl}
            alt={product.name}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px"
            className="object-contain p-3"
          />
        )}
        <div className="absolute left-3 top-3 flex gap-1.5">
          {product.badges.includes("sale") && (
            <span className="rounded-badge bg-danger px-2.5 py-1 text-[11px] font-semibold text-white">
              {t("sale")}
            </span>
          )}
          {product.badges.includes("new") && (
            <span className="rounded-badge bg-ok px-2.5 py-1 text-[11px] font-semibold text-white">
              {t("new")}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 border-t border-line-soft p-4">
        <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-ink">
          {product.name}
        </h3>
        {product.ratingAvg !== null && product.ratingCount !== null && (
          <span className="flex items-center gap-1 text-xs text-ink-2">
            <Star size={13} className="fill-warn text-warn" />
            {product.ratingAvg} ({product.ratingCount})
          </span>
        )}
        <div className="mt-auto flex flex-col gap-1.5">
          <Price {...product} />
          {product.promotion ? (
            <p className="text-[13px] text-ok">{product.promotion}</p>
          ) : (
            plans?.prepaidFrom != null && (
              <p className="text-[13px] text-ink-2">
                {t("prepaidFrom", { amount: yen(plans.prepaidFrom) })}
                {plans.maxSaving != null &&
                  ` · ${t("saveUpTo", { amount: yen(plans.maxSaving) })}`}
              </p>
            )
          )}
          {product.flash && <FlashNote flash={product.flash} />}
          {soldOut && (
            <p className="text-[13px] font-semibold text-danger">
              {t("soldOut")}
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}
