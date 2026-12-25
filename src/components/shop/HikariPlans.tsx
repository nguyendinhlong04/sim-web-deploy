"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import HikariCoverage from "./HikariCoverage";
import OrderButtons from "./OrderButtons";
import Price from "./Price";
import { yen } from "@/lib/format";
import type { Hikari } from "@/lib/simcard";

type Props = { productId: number; name: string; hikari: Hikari };

/** Fibre plans: one price per housing type and speed. */
export default function HikariPlans({ productId, name, hikari }: Props) {
  const t = useTranslations("Shop");
  const viewedHousing = Math.max(
    0,
    hikari.productIds.findIndex((row) => row.includes(productId))
  );
  const [housing, setHousing] = useState(viewedHousing);
  const [speed, setSpeed] = useState(
    Math.max(0, hikari.productIds[viewedHousing].indexOf(productId))
  );
  const cell = hikari.cells[housing][speed];
  const housingName = (type: string) =>
    type === "mansion" ? t("housingMansion") : t("housingHouse");

  const fees: [string, string | null][] = [
    [t("adminFee"), cell.adminFee && yen(cell.adminFee)],
    [t("installFee"), cell.installVisit && yen(cell.installVisit)],
    [t("deviceFee"), cell.deviceFee && `${yen(cell.deviceFee)}${t("perMonth")}`],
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
  ].map(([label, value]) => [label as string, (value || null) as string | null]);

  return (
    <div className="flex flex-col gap-5">
      <Price
        price={hikari.monthly[housing][speed]}
        originalPrice={null}
        priceUnit="month"
        large
      />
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
      <dl className="divide-y divide-line-soft rounded-input border border-line bg-surface px-4">
        {fees.map(
          ([label, value]) =>
            value && (
              <div key={label} className="flex justify-between gap-4 py-3 text-sm">
                <dt className="text-ink-2">{label}</dt>
                <dd className="text-right font-medium text-ink">{value}</dd>
              </div>
            )
        )}
      </dl>
      {hikari.benefits.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink-2">
          {hikari.benefits.map((benefit) => (
            <li key={benefit}>{benefit}</li>
          ))}
        </ul>
      )}
      <HikariCoverage productId={productId} />
      <OrderButtons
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
      <p className="mb-2 text-sm font-semibold text-ink">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((option, i) => (
          <button
            key={option}
            type="button"
            aria-pressed={i === value}
            onClick={() => onChange(i)}
            className={`min-h-[44px] rounded-input border px-4 text-sm font-medium transition-colors ${
              i === value
                ? "border-accent bg-accent/5 text-accent"
                : "border-line bg-surface text-ink-2 hover:border-ink-3"
            }`}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
