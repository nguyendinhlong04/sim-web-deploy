import { useTranslations } from "next-intl";
import { yen } from "@/lib/format";

type Props = {
  price: number;
  originalPrice: number | null;
  priceUnit: "month" | "once" | "none";
};

/** Price line of a product card. */
export default function Price({ price, originalPrice, priceUnit }: Props) {
  const t = useTranslations("Shop");
  // Electricity has no single price; it depends on area and usage.
  if (priceUnit === "none") {
    return (
      <span className="text-[13px] font-medium leading-[1.4] text-accent">
        {t("priceByUsage")}
      </span>
    );
  }
  return (
    <span className="flex flex-wrap items-baseline gap-1.5">
      <span className="text-xl font-semibold tracking-[-.02em] text-ink">
        {yen(price)}
      </span>
      {priceUnit === "month" && (
        <span className="text-xs text-[#A6AEBB]">{t("perMonth")}</span>
      )}
      {originalPrice !== null && (
        <s className="text-xs text-[#A6AEBB]">{yen(originalPrice)}</s>
      )}
    </span>
  );
}
