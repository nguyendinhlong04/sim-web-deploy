"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import BesideGallery from "./BesideGallery";
import HikariCoverage from "./HikariCoverage";
import OrderButtons from "./OrderButtons";
import { PriceCard, PriceRow } from "./PriceCard";
import { appPath } from "@/lib/app-links";
import { yen } from "@/lib/format";
import type { Hikari } from "@/lib/simcard";

type Props = { productId: number; name: string; hikari: Hikari };

/** Fibre plans: one price per housing type and speed. */
export default function HikariPlans({ productId, name, hikari }: Props) {
  const t = useTranslations("Shop");
  const viewedHousing = Math.max(
    0,
    hikari.productIds.findIndex((row) => row.includes(productId)),
  );
  const [housing, setHousing] = useState(viewedHousing);
  const [speed, setSpeed] = useState(
    Math.max(0, hikari.productIds[viewedHousing].indexOf(productId)),
  );
  const cell = hikari.cells[housing][speed];
  const housingName = (type: string) =>
    type === "mansion" ? t("housingMansion") : t("housingHouse");

  const fees: [string, string | null][] = [
    [t("adminFee"), cell.adminFee && yen(cell.adminFee)],
    [t("installFee"), cell.installVisit && yen(cell.installVisit)],
    [
      t("deviceFee"),
      cell.deviceFee && `${yen(cell.deviceFee)}${t("perMonth")}`,
    ],
    [
      t("routerRent"),
      cell.routerRent === 0
        ? t("free")
        : cell.routerRent && `${yen(cell.routerRent)}${t("perMonth")}`,
    ],
    [
      t("contractTerm"),
      cell.contractMonths && t("months", { months: cell.contractMonths }),
    ],
    [t("cancelFee"), cell.cancelFee && yen(cell.cancelFee)],
    [t("openingTime"), cell.openingTimeText],
  ].map(([label, value]) => [
    label as string,
    (value || null) as string | null,
  ]);

  return (
    <div className="flex flex-col gap-5">
      <PriceCard>
        <PriceRow
          label={t("monthlyPrice")}
          price={hikari.monthly[housing][speed]}
          originalPrice={null}
          main
        />
        <dl className="divide-y divide-[#F4F5F8] bg-[#FAFBFC] px-5 lg:bg-white">
          {fees.map(
            ([label, value]) =>
              value && (
                <div
                  key={label}
                  className="flex justify-between gap-4 py-3 text-[13px]"
                >
                  <dt className="text-ink-2">{label}</dt>
                  <dd className="text-right font-semibold text-ink">{value}</dd>
                </div>
              ),
          )}
        </dl>
      </PriceCard>
      <Choice
        label={t("housing")}
        options={hikari.housingTypes.map(housingName)}
        value={housing}
        onChange={setHousing}
      />
      <Choice
        label={t("speed")}
        options={hikari.speeds}
        value={speed}
        onChange={setSpeed}
      />
      {hikari.benefits.length > 0 && (
        <ul className="flex flex-col gap-3">
          {hikari.benefits.map((benefit) => (
            <li key={benefit} className="flex items-start gap-2.5">
              <Check
                className="mt-px h-[18px] w-[18px] shrink-0 text-accent"
                strokeWidth={2}
              />
              <span className="min-w-0 text-[14.5px] leading-[1.5] text-[#3F4754]">
                {benefit}
              </span>
            </li>
          ))}
        </ul>
      )}
      <BesideGallery>
        <HikariCoverage productId={productId} />
      </BesideGallery>
      <OrderButtons
        product={{ id: hikari.productIds[housing][speed], name }}
        appPath={appPath.product(hikari.productIds[housing][speed])}
        bar={
          <>
            {yen(hikari.monthly[housing][speed])}{" "}
            <span className="whitespace-nowrap text-xs font-medium text-ink-2">
              {t("perMonth")}
            </span>
          </>
        }
        chatDraft={t("chatDraft", {
          product: `${name} (${housingName(hikari.housingTypes[housing])}, ${hikari.speeds[speed]})`,
        })}
      />
    </div>
  );
}

function Choice({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: number;
  onChange: (index: number) => void;
}) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-[11px] font-mono text-[11px] uppercase tracking-[.08em] text-[#9AA3B2]">
        {label}
      </p>
      <div className="flex flex-wrap gap-[9px]">
        {options.map((option, i) => (
          <button
            key={option}
            type="button"
            aria-pressed={i === value}
            onClick={() => onChange(i)}
            className={`rounded-[11px] px-4 py-[11px] text-[13.5px] transition-colors ${
              i === value
                ? "border-[1.4px] border-accent font-semibold text-accent"
                : "border border-line font-medium text-ink-2 hover:border-ink"
            }`}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
