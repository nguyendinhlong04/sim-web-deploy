import Link from "next/link";
import {
  ChevronRight,
  FileText,
  IdCard,
  PenLine,
  ShieldCheck,
  Undo2,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { PriceCard, PriceRow } from "./PriceCard";
import { shopDate, yen } from "@/lib/format";
import type { PlanOption } from "@/lib/simcard";

/** "6 months", "1 year", "18 months": whole years as years, as in the app. */
export function useTermText() {
  const t = useTranslations("Rental");
  return (months: number) =>
    months % 12 === 0
      ? t("years", { count: months / 12 })
      : t("months", { count: months });
}

/** Rent, first payment and contract term of the selected rental plan. */
export function RentalPrices({ plan }: { plan: PlanOption }) {
  const t = useTranslations("Rental");
  const shop = useTranslations("Shop");
  const locale = useLocale();
  const termText = useTermText();
  const { minMonths, cancelFee } = plan.rental!;
  const term = minMonths ? termText(minMonths) : null;
  const facts = [
    plan.nextBillingDate && {
      label: t("nextBill"),
      value: shopDate(plan.nextBillingDate, locale),
    },
    term && { label: t("term"), value: term },
    term && {
      label: t("cancelFee"),
      value: cancelFee
        ? t("cancelOnce", { amount: yen(cancelFee) })
        : t("noCancelFee"),
    },
  ].filter((fact) => !!fact);

  return (
    <PriceCard>
      <PriceRow
        label={t("fee")}
        price={plan.price}
        unit={shop("perMonth")}
        originalPrice={plan.originalPrice}
        main
      />
      {plan.firstMonthFee !== null && (
        <PriceRow
          label={t("first")}
          price={plan.firstMonthFee}
          originalPrice={plan.firstMonthFeeOriginal}
        />
      )}
      {facts.map(({ label, value }) => (
        <p
          key={label}
          className="flex items-baseline justify-between gap-4 px-5 py-3 text-[13px] text-ink-2"
        >
          {label}
          <b className="text-right font-semibold text-ink">{value}</b>
        </p>
      ))}
      <p className="bg-[#FAFBFC] px-5 py-4 text-[13px] leading-[1.55] text-ink-2 lg:bg-white">
        {term ? t("afterTerm", { months: term }) : t("noTermNote")}
      </p>
    </PriceCard>
  );
}

type TermsProps = {
  rents: PlanOption[];
  selectedId: number;
  onSelect: (productId: number) => void;
};

/** Contract terms of a device, each with its own rent and cancellation fee. */
export function RentalTerms({ rents, selectedId, onSelect }: TermsProps) {
  const t = useTranslations("Rental");
  const shop = useTranslations("Shop");
  const termText = useTermText();

  return (
    <div
      role="group"
      aria-label={t("chooseTerm")}
      className="mt-3 rounded-[14px] bg-[#F4F7FE] p-3"
    >
      <div className="px-1 text-[13px] font-semibold text-ink">
        {t("chooseTerm")}
      </div>
      <div className="mt-2.5 flex flex-col gap-2">
        {rents.map(({ productId, price, inStock, rental }) => {
          const on = productId === selectedId;
          return (
            <button
              key={productId}
              type="button"
              aria-pressed={on}
              onClick={() => onSelect(productId)}
              className={`flex items-center justify-between gap-3 rounded-[12px] border px-3.5 py-3 text-left transition-colors ${
                on
                  ? "border-accent bg-white shadow-[inset_0_0_0_.4px_#1E63D0]"
                  : "border-line bg-white hover:border-ink"
              }`}
            >
              <span className="min-w-0">
                <span
                  className={`block text-[14px] font-semibold leading-tight ${on ? "text-accent" : "text-ink"}`}
                >
                  {rental!.minMonths
                    ? termText(rental!.minMonths)
                    : t("noTerm")}
                </span>
                <span className="mt-1 block text-[12px] leading-[1.4] text-ink-2">
                  {!rental!.minMonths
                    ? t("stopAnytime")
                    : rental!.cancelFee
                      ? t("termFee", { amount: yen(rental!.cancelFee) })
                      : t("termNoFee")}
                </span>
                {inStock === false && (
                  <span className="mt-1 block text-[11px] text-danger">
                    {shop("soldOut")}
                  </span>
                )}
              </span>
              <span className="shrink-0 whitespace-nowrap text-[14px] font-semibold text-ink">
                {yen(price)}
                <span className="text-[12px] font-medium text-ink-2">
                  {shop("perMonth")}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const STEPS = [
  { key: "photos", sub: "photosSub", Icon: IdCard },
  { key: "sign", sub: null, Icon: PenLine },
  { key: "review", sub: null, Icon: ShieldCheck },
  { key: "giveBack", sub: "giveBackSub", Icon: Undo2 },
] as const;

/** What the renter has to do and the way to read the contract beforehand. */
export function RentalSteps({ contractUrl }: { contractUrl: string }) {
  const t = useTranslations("Rental");

  return (
    <div className="mt-5 overflow-hidden rounded-[18px] border border-[#E7EBF4] bg-white">
      <div className="px-4 pt-4 text-[14.5px] font-semibold text-ink">
        {t("whenTitle")}
      </div>
      <ul className="flex flex-col gap-3 p-4">
        {STEPS.map(({ key, sub, Icon }) => (
          <li key={key} className="flex items-center gap-3">
            <span
              className={`flex h-[34px] w-[34px] shrink-0 items-center justify-center self-start rounded-[10px] ${key === "giveBack" ? "bg-[#FFF6E5] text-[#9A6400]" : "bg-accent/[.08] text-accent"}`}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </span>
            <span className="min-w-0 text-[13.5px] font-medium leading-[1.45] text-ink">
              {t(key)}
              {sub && (
                <span className="mt-0.5 block text-[12.5px] font-normal text-ink-2">
                  {t(sub)}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
      <Link
        href={contractUrl}
        prefetch={false}
        className="flex items-center gap-2 border-t border-line-soft px-4 py-3.5 text-[13.5px] font-semibold text-accent transition-colors hover:bg-accent/5"
      >
        <FileText className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} />
        <span className="min-w-0 flex-1">{t("readContract")}</span>
        <ChevronRight className="h-4 w-4 shrink-0" strokeWidth={2} />
      </Link>
    </div>
  );
}
