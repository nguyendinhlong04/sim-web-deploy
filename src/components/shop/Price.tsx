import { useTranslations } from "next-intl";
import { yen } from "@/lib/format";

type Props = {
  price: number;
  originalPrice: number | null;
  priceUnit: "month" | "once" | "none";
  large?: boolean;
};

export default function Price({ price, originalPrice, priceUnit, large }: Props) {
  const t = useTranslations("Shop");
  // Electricity has no single price; it depends on area and usage.
  if (priceUnit === "none") {
    return (
      <span className="text-sm font-semibold text-accent">
        {t("priceByUsage")}
      </span>
    );
  }
  return (
    <span className="flex flex-wrap items-baseline gap-x-2">
      <span
        className={`font-semibold tracking-[-.02em] text-ink ${large ? "text-[32px]" : "text-lg"}`}
      >
        {yen(price)}
        {priceUnit === "month" && (
          <span className="text-[.6em] font-medium text-ink-2">
            {t("perMonth")}
          </span>
        )}
      </span>
      {originalPrice !== null && (
        <s className="text-sm text-ink-3">{yen(originalPrice)}</s>
      )}
    </span>
  );
}
