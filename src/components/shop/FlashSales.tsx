import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import FlashNote from "./FlashNote";
import Price from "./Price";
import { categoryIcon } from "./ProductCard";
import ShopImage from "./ShopImage";
import { productPath } from "@/lib/format";
import type { FlashSale, ProductCardData } from "@/lib/simcard";

type Props = { sales: FlashSale[]; products: ProductCardData[] };

export default function FlashSales({ sales, products }: Props) {
  const t = useTranslations("Shop");
  const locale = useLocale();

  return (
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 lg:gap-[22px]">
      {sales.map((sale) => {
        const Icon = categoryIcon(sale.categoryKey);
        // For a monthly product the sale price is what is paid on delivery.
        const monthly =
          sale.priceUnit === "once" &&
          products.find((p) => p.id === sale.productId)?.priceUnit === "month";
        return (
          <Link
            key={sale.id}
            href={productPath(locale, { ...sale, id: sale.productId })}
            prefetch={false}
            className="flex min-w-0 items-center gap-4 rounded-card border border-[#ECEEF2] bg-white p-4 transition-all duration-200 hover:-translate-y-[3px] hover:border-accent/40 hover:shadow-[0_18px_36px_-22px_rgba(16,24,40,.3)]"
          >
            <span className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[14px]">
              {sale.imageUrl ? (
                <ShopImage
                  src={sale.imageUrl}
                  alt=""
                  sizes="96px"
                  className="object-contain"
                />
              ) : (
                <Icon className="h-10 w-10 text-[#C2CAD6]" strokeWidth={1.3} />
              )}
            </span>
            <span className="min-w-0">
              <span className="mb-2 line-clamp-2 text-[15px] font-semibold leading-[1.3] text-ink">
                {sale.name}
              </span>
              {monthly && (
                <span className="mb-1 block font-mono text-[10px] uppercase tracking-[.04em] text-[#9AA3B2]">
                  {t("firstPayment")}
                </span>
              )}
              <Price {...sale} />
              <FlashNote flash={sale.flash} />
            </span>
          </Link>
        );
      })}
    </div>
  );
}
