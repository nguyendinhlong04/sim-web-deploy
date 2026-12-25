"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import FlashNote from "./FlashNote";
import OrderButtons from "./OrderButtons";
import Price from "./Price";
import { shopDate, yen } from "@/lib/format";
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
};

/** Price, ways to pay and order buttons. Numbers follow the selected plan. */
export default function ProductDetail({ product }: Props) {
  const t = useTranslations("Shop");
  const locale = useLocale();
  const plans: PlanOption[] = product.planOptions.length
    ? product.planOptions
    : [
        {
          ...product,
          productId: product.id,
          label: null,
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
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Price {...plan} large />
        {plan.firstMonthFee !== null && (
          <p className="text-[15px] text-ink-2">
            {t("firstPayment")}{" "}
            <b className="font-semibold text-ink">{yen(plan.firstMonthFee)}</b>{" "}
            {plan.firstMonthFeeOriginal !== null && (
              <s className="text-ink-3">{yen(plan.firstMonthFeeOriginal)}</s>
            )}
          </p>
        )}
        {plan.nextBillingDate && (
          <p className="text-[15px] text-ink-2">
            {t("nextBilling", { date: shopDate(plan.nextBillingDate, locale) })}
          </p>
        )}
        {plan.saving !== null && (
          <p className="text-[15px] font-medium text-ok">
            {t("saving", { amount: yen(plan.saving) })}{" "}
            {plan.compareTotal !== null && (
              <s className="font-normal text-ink-3">
                {yen(plan.compareTotal)}
              </s>
            )}
          </p>
        )}
        {plan.flash && <FlashNote flash={plan.flash} />}
      </div>

      {plans.length > 1 && (
        <fieldset>
          <legend className="mb-2.5 text-sm font-semibold text-ink">
            {t("choosePlan")}
          </legend>
          <div className="flex flex-col gap-2">
            {plans.map((option) => (
              <label
                key={option.productId}
                className={`flex min-h-[52px] cursor-pointer items-center gap-3 rounded-input border px-4 py-3 transition-colors focus-within:ring-2 focus-within:ring-accent/40 ${
                  option === plan
                    ? "border-accent bg-accent/5"
                    : "border-line bg-surface hover:border-ink-3"
                }`}
              >
                <input
                  type="radio"
                  name="plan"
                  className="h-4 w-4 accent-accent"
                  checked={option === plan}
                  onChange={() => setSelectedId(option.productId)}
                />
                <span className="flex-1 text-[15px] font-medium text-ink">
                  {option.label}
                  {option.inStock === false && (
                    <span className="ml-2 text-[13px] text-danger">
                      {t("soldOut")}
                    </span>
                  )}
                </span>
                <span className="text-[15px] font-semibold text-ink">
                  {yen(option.price)}
                  {option.priceUnit === "month" && (
                    <span className="text-xs font-medium text-ink-2">
                      {t("perMonth")}
                    </span>
                  )}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {plan.returnSupport && (
        <p className="text-sm leading-relaxed text-ink-2">
          {plan.returnSupport}
        </p>
      )}
      {plan.requiresDocuments && (
        <p className="text-sm leading-relaxed text-ink-2">
          {t("documentsNeeded")}
        </p>
      )}
      {soldOut && (
        <p className="text-[15px] font-semibold text-danger">{t("soldOut")}</p>
      )}
      <OrderButtons
        soldOut={soldOut}
        chatDraft={t("chatDraft", { product: title })}
      />
    </div>
  );
}
