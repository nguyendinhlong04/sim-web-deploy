import Link from "next/link";
import { Zap } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import FlashCountdown from "./FlashCountdown";
import FlashNote from "./FlashNote";
import Price from "./Price";
import { categoryIcon } from "./category-icons";
import ShopImage from "./ShopImage";
import { ThemeSticker } from "@/components/theme/Decor";
import { productPath } from "@/lib/format";
import type { FlashSale, ProductCardData } from "@/lib/simcard";

type Props = { sales: FlashSale[]; products: ProductCardData[] };

export default function FlashSales({ sales, products }: Props) {
  const t = useTranslations("Shop");
  const home = useTranslations("Home");
  const locale = useLocale();
  const [firstEnd] = sales.map((sale) => sale.flash.endsAt).sort();

  return (
    <div>
      <div className="relative overflow-hidden rounded-[16px] bg-[linear-gradient(120deg,#F0553B,#D0322E)] p-4 lg:px-7 lg:py-5">
        <span className="absolute -right-[30px] -top-[34px] h-[120px] w-[120px] rounded-full bg-white/10" />
        <span className="absolute -bottom-[46px] right-9 h-24 w-24 rounded-full bg-[#FFDC5A]/[.22]" />
        <div className="relative flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="flex items-center gap-1.5 text-base font-bold uppercase tracking-[.03em] text-white lg:text-[22px]">
              <Zap
                className="h-[18px] w-[18px] shrink-0 fill-[#FFD84D] text-[#FFD84D] lg:h-6 lg:w-6"
                aria-hidden
              />
              {t("flashSale")}
            </h3>
            <p className="mt-1 text-xs leading-[1.4] text-white/95 lg:text-[15px]">
              {home("flashUntil")}
            </p>
          </div>
          <FlashCountdown until={firstEnd} />
        </div>
      </div>
      <div
        className={`mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:gap-3.5 ${sales.length % 6 === 0 ? "lg:grid-cols-6" : "lg:grid-cols-5"}`}
      >
        {sales.map((sale, i) => {
          const Icon = categoryIcon(sale.categoryKey);
          // For a monthly product the sale price is what is paid on delivery.
          const monthly =
            sale.priceUnit === "once" &&
            products.find((p) => p.id === sale.productId)?.priceUnit ===
              "month";
          const { soldPercent } = sale.flash;
          const off =
            sale.originalPrice !== null && sale.originalPrice > sale.price
              ? Math.round((1 - sale.price / sale.originalPrice) * 100)
              : 0;
          return (
            <Link
              key={sale.id}
              href={productPath(locale, { ...sale, id: sale.productId })}
              prefetch={false}
              className="relative flex min-w-0 flex-col rounded-[13px] border border-[#E7EBF4] bg-white p-2.5 transition-colors duration-200 hover:border-danger/50 lg:p-3"
            >
              <span className="relative flex aspect-[3/2] items-center justify-center overflow-hidden rounded-[9px] bg-[#EEF3FB]">
                {sale.imageUrl ? (
                  <ShopImage
                    src={sale.imageUrl}
                    alt=""
                    sizes="(max-width: 640px) 50vw, 220px"
                    className="object-cover"
                  />
                ) : (
                  <Icon className="h-10 w-10 text-[#9DB6DF]" />
                )}
                {off > 0 && (
                  <span className="absolute left-1.5 top-1.5 rounded-[7px] bg-danger px-1.5 py-0.5 text-[11px] font-bold text-white">
                    -{off}%
                  </span>
                )}
              </span>
              <span className="mb-2 mt-2.5 line-clamp-3 text-[13.5px] font-semibold leading-[1.35] text-ink lg:text-[14.5px]">
                {sale.name}
              </span>
              <span className="mt-auto block">
                {monthly && (
                  <span className="mb-0.5 block text-[11.5px] text-ink-2">
                    {t("firstPayment")}
                  </span>
                )}
                <Price {...sale} sale />
                {(sale.flash.gift || sale.flash.billingMonths) && (
                  <FlashNote flash={sale.flash} terms />
                )}
                {soldPercent !== null && soldPercent > 0 && (
                  <>
                    <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-[#FBE3DE]">
                      <span
                        className="draw-bar block h-full rounded-full bg-[linear-gradient(90deg,#F0553B,#D0322E)]"
                        style={{ width: `${Math.min(100, soldPercent)}%` }}
                      />
                    </span>
                    <span className="mt-1 block text-[11.5px] text-ink-2">
                      {t("flashSold", { percent: soldPercent })}
                    </span>
                  </>
                )}
              </span>
              <ThemeSticker index={i} promo />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
