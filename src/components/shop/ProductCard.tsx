import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Laptop, Smartphone, Tablet, Wifi, Zap } from "lucide-react";
import Price from "./Price";
import ShopImage from "./ShopImage";
import { productPath, yen } from "@/lib/format";
import { simFacts } from "@/lib/sim";
import type { ProductCardData } from "@/lib/simcard";

const ICONS: Record<string, typeof Smartphone> = {
  electricity: Zap,
  fixed_broadband: Wifi,
  home_wifi: Wifi,
  pocket_wifi: Wifi,
  tablet: Tablet,
  laptop: Laptop,
};

export function categoryIcon(key: string) {
  return ICONS[key] ?? Smartphone;
}

export default function ProductCard({ product }: { product: ProductCardData }) {
  const t = useTranslations("Shop");
  const common = useTranslations("Common");
  const locale = useLocale();
  const isSim = product.categoryKey === "sim";
  const sim = isSim ? simFacts(product.name) : null;
  const Icon = categoryIcon(product.categoryKey);
  const { flashFirstPayment: flashPrice, planSummary } = product;
  const badge = product.flash
    ? { text: t("flashSale"), className: "bg-danger" }
    : product.badges.includes("sale")
      ? { text: common("sale"), className: "bg-accent" }
      : product.badges.includes("new")
        ? { text: t("new"), className: "bg-[#0B0F1A]" }
        : null;

  return (
    <Link
      href={productPath(locale, product)}
      prefetch={false}
      className={`group flex min-w-0 flex-col overflow-hidden rounded-card border border-[#ECEEF2] bg-white transition-all duration-200 hover:-translate-y-[3px] hover:border-accent/40 hover:shadow-[0_18px_36px_-22px_rgba(16,24,40,.3)] ${product.inStock === false ? "opacity-60" : ""}`}
    >
      <div
        className={`relative aspect-square overflow-hidden ${product.imageUrl ? "bg-white" : "bg-[repeating-linear-gradient(135deg,#F1F4F8_0_10px,#F7F9FC_10px_20px)]"}`}
      >
        {product.imageUrl ? (
          <ShopImage
            src={product.imageUrl}
            alt={product.name}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px"
            className="object-contain transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Icon className="h-12 w-12 text-[#C2CAD6]" strokeWidth={1.3} />
          </div>
        )}
        {badge && (
          <span
            className={`absolute left-3 top-3 rounded-md px-2 py-[3px] font-mono text-[10px] font-semibold tracking-[.04em] text-white ${badge.className}`}
          >
            {badge.text}
          </span>
        )}
        {sim?.data ? (
          <span className="absolute bottom-3 right-3 rounded-md bg-white/[.88] px-2 py-[3px] font-mono text-[10px] font-medium text-ink-2">
            {sim.data}
          </span>
        ) : (
          product.ratingAvg !== null && (
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-[3px] rounded-md bg-white/[.88] px-2 py-[3px] font-mono text-[10px] font-medium text-ink-2">
              <span className="text-accent">★</span>
              {product.ratingAvg.toFixed(1)}
            </span>
          )
        )}
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-[18px]">
        {(sim?.carrier ?? product.brand) && (
          <span
            className={`font-mono text-[10px] uppercase tracking-[.05em] ${isSim ? "text-accent" : "text-[#9AA3B2]"}`}
          >
            {sim?.carrier ?? product.brand}
          </span>
        )}
        <h3 className="mt-2 line-clamp-3 text-[15.5px] font-semibold leading-[1.3] text-ink">
          {product.name}
        </h3>
        <div className="mt-auto pt-[13px]">
          <Price {...product} />
          {flashPrice && (
            <p className="mt-1.5 text-xs leading-[1.45] text-[#697186]">
              {t("firstPayment")}{" "}
              <b className="font-semibold text-danger">
                {yen(flashPrice.price)}
              </b>
              {flashPrice.originalPrice !== null && (
                <s className="ml-1 text-[#A6AEBB]">
                  {yen(flashPrice.originalPrice)}
                </s>
              )}
            </p>
          )}
          {planSummary?.prepaidFrom != null && (
            <p className="mt-1.5 text-xs leading-[1.45] text-[#697186]">
              {t("prepaidFrom", { amount: yen(planSummary.prepaidFrom) })}
              {planSummary.maxSaving !== null && (
                <span className="text-ok">
                  {" · "}
                  {t("saveUpTo", { amount: yen(planSummary.maxSaving) })}
                </span>
              )}
            </p>
          )}
          {product.inStock === false && (
            <p className="mt-1.5 text-xs font-semibold text-danger">
              {t("soldOut")}
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}
