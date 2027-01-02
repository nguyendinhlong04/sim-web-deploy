"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CornerUpLeft } from "lucide-react";
import AssuranceCard from "./AssuranceCard";
import BesideGallery from "./BesideGallery";
import FlashNote from "./FlashNote";
import OrderButtons from "./OrderButtons";
import { PriceCard, PriceRow } from "./PriceCard";
import { appPath } from "@/lib/app-links";
import { shopDate, yen } from "@/lib/format";
import type { Assurance } from "@/lib/assurance";
import type { PlanOption, ProductDetailData } from "@/lib/simcard";

type Props = {
  product: Pick<
    ProductDetailData,
    | "id"
    | "name"
    | "price"
    | "originalPrice"
    | "priceUnit"
    | "firstMonthFee"
    | "firstMonthFeeOriginal"
    | "nextBillingDate"
    | "flash"
    | "inStock"
    | "requiresDocuments"
    | "planOptions"
  >;
  /** Trial and warranty of each plan, by product id. */
  assurances: Record<number, Assurance[]>;
};

/** Price, ways to pay and order buttons. Numbers follow the selected plan. */
export default function ProductDetail({ product, assurances }: Props) {
  const t = useTranslations("Shop");
  const locale = useLocale();
  const plans: PlanOption[] = product.planOptions.length
    ? product.planOptions
    : [
        {
          ...product,
          productId: product.id,
          label: null,
          months: null,
          compareTotal: null,
          saving: null,
          returnSupport: null,
        },
      ];
  // The API lists the product being viewed first.
  const [selectedId, setSelectedId] = useState(plans[0].productId);
  const plan = plans.find((p) => p.productId === selectedId) ?? plans[0];
  const soldOut = plan.inStock === false;
  const title = plan.label ? `${product.name} (${plan.label})` : product.name;

  return (
    <div>
      {plan.priceUnit === "once" && plans.length === 1 ? (
        <div>
          <div className="flex flex-wrap items-baseline gap-3">
            <span key={plan.price} className="swap text-4xl font-semibold tracking-[-.025em] text-ink lg:text-[42px] lg:text-accent">
              {yen(plan.price)}
            </span>
            {plan.originalPrice !== null && (
              <s className="text-[17px] text-[#A6AEBB]">
                {yen(plan.originalPrice)}
              </s>
            )}
          </div>
          {plan.flash && <FlashNote flash={plan.flash} />}
        </div>
      ) : (
        <PriceCard>
          <PriceRow
            label={t(
              plan.priceUnit === "month" ? "monthlyPrice" : "oneTimePrice",
            )}
            price={plan.price}
            originalPrice={plan.originalPrice}
            main
          >
            {plan.priceUnit === "once" && plan.months !== null && (
              <p className="mt-2 text-[13px] leading-[1.5] text-ink-2">
                {t("useWhole", { months: plan.months })}
              </p>
            )}
            {plan.flash && <FlashNote flash={plan.flash} />}
          </PriceRow>
          {plan.priceUnit === "once" && <PrepaidRows plan={plan} />}
          {plan.firstMonthFee !== null && (
            <PriceRow
              label={t("firstPayment")}
              price={plan.firstMonthFee}
              originalPrice={plan.firstMonthFeeOriginal}
            />
          )}
          {plan.nextBillingDate && (
            <p className="bg-[#FAFBFC] px-5 py-4 lg:bg-white text-[13px] text-ink-2">
              {t("nextBilling", {
                date: shopDate(plan.nextBillingDate, locale),
              })}
            </p>
          )}
        </PriceCard>
      )}

      {plan.returnSupport && (
        <p className="mt-3 flex items-start gap-[9px] text-[12.5px] leading-[1.5] text-[#697186]">
          <CornerUpLeft
            className="mt-px h-4 w-4 shrink-0 text-accent"
            strokeWidth={1.8}
          />
          <span className="min-w-0">{plan.returnSupport}</span>
        </p>
      )}

      <BesideGallery>
        <AssuranceCard items={assurances[plan.productId] ?? []} />
      </BesideGallery>

      {plans.length > 1 && (
        <div className="mt-6" role="group" aria-label={t("choosePlan")}>
          <div className="font-mono text-[11px] uppercase tracking-[.08em] text-[#9AA3B2]">
            {t("choosePlan")}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-x-[9px] gap-y-4 sm:grid-cols-3">
            {plans.map((option) => (
              <button
                key={option.productId}
                type="button"
                aria-pressed={option === plan}
                onClick={() => setSelectedId(option.productId)}
                className={`relative rounded-[12px] px-2 py-[11px] text-center text-[13.5px] leading-tight transition-colors ${
                  option === plan
                    ? "border-[1.4px] border-accent bg-accent/[.05] font-semibold text-accent"
                    : "border border-line font-medium text-ink-2 hover:border-ink"
                }`}
              >
                {option.label}
                <span className="mt-1 block text-[12px] font-medium text-ink-2">
                  {yen(option.price)}
                  {option.priceUnit === "month" && t("perMonth")}
                </span>
                {option.inStock === false && (
                  <span className="mt-1 block text-[11px] text-danger">
                    {t("soldOut")}
                  </span>
                )}
                {option.saving !== null && (
                  <span className="absolute -top-2.5 right-1.5 rounded-md bg-[#0E2450] px-1.5 py-[2px] font-mono text-[9.5px] font-semibold text-white">
                    −{yen(option.saving)}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {plan.requiresDocuments && (
        <p className="mt-5 rounded-[12px] border border-accent/[.14] bg-accent/5 px-3.5 py-3 text-[12.5px] leading-[1.5] text-[#3F4754]">
          {t("documentsNeeded")}
        </p>
      )}
      {soldOut && (
        <p className="mt-5 text-[15px] font-semibold text-danger">
          {t("soldOut")}
        </p>
      )}
      <div className="mt-6">
        <OrderButtons
          product={{ id: plan.productId, name: title }}
          appPath={appPath.product(plan.productId)}
          bar={
            <>
              {yen(plan.price)}{" "}
              {plan.priceUnit === "month" && (
                <span className="whitespace-nowrap text-xs font-medium text-ink-2">
                  {t("perMonth")}
                </span>
              )}
            </>
          }
          soldOut={soldOut}
          chatDraft={t("chatDraft", { product: title })}
        />
      </div>
    </div>
  );
}

/** What a prepaid plan costs next to paying by the month, as in the app. */
function PrepaidRows({ plan }: { plan: PlanOption }) {
  const t = useTranslations("Shop");
  const { months, compareTotal, saving } = plan;
  const row = "flex items-baseline justify-between gap-4 px-5 py-3 text-[13px]";

  return (
    <>
      {months !== null && (
        <p className={`${row} text-ink-2`}>
          {t("equivalent")}
          <b className="shrink-0 font-semibold text-ink">
            ≈ {yen(Math.round(plan.price / months))}
            {t("perMonth")}
          </b>
        </p>
      )}
      {months !== null && compareTotal !== null && (
        <p className={`${row} text-ink-2`}>
          {t("ifMonthly", { months })}
          <b className="shrink-0 font-semibold text-ink">{yen(compareTotal)}</b>
        </p>
      )}
      {saving !== null && saving > 0 && (
        <p className={`${row} bg-ok/[.06] font-semibold text-[#157A51]`}>
          {t("youSave")}
          <b className="shrink-0 font-semibold">{yen(saving)}</b>
        </p>
      )}
    </>
  );
}
