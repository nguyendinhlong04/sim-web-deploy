"use client";

import { useState } from "react";
import type { RegionPricing, BillBreakdown } from "@/lib/electricity-pricing";
import { estimateKwhFromBill, calcOldBillBreakdown, calcNewBillBreakdown } from "@/lib/electricity-pricing";

type Props = {
  region: RegionPricing;
  t: (key: string) => string;
};

export default function SavingsCalculator({ region, t }: Props) {
  const [inputMode, setInputMode] = useState<"bill" | "kwh">("bill");
  const [ampere, setAmpere] = useState(30);
  const [monthlyBill, setMonthlyBill] = useState("");
  const [monthlyKwh, setMonthlyKwh] = useState("");
  const [result, setResult] = useState<{
    oldMonthly: number;
    newMonthly: number;
    yearlySaving: number;
    estimatedKwh: number;
    oldBreakdown: BillBreakdown;
    newBreakdown: BillBreakdown;
  } | null>(null);

  const ampereOptions = region.isMinimumFee ? [] : region.basicFee.map((r) => r.ampere);

  const handleCalc = () => {
    let kwh = 0;

    if (inputMode === "bill") {
      const bill = parseFloat(monthlyBill);
      if (!bill || bill <= 0) return;
      kwh = estimateKwhFromBill(region, bill, ampere);
    } else {
      kwh = parseFloat(monthlyKwh);
      if (!kwh || kwh <= 0) return;
    }

    const oldBreakdown = calcOldBillBreakdown(region, kwh, ampere);
    const newBreakdown = calcNewBillBreakdown(region, kwh, ampere);
    const yearlySaving = (oldBreakdown.total - newBreakdown.total) * 12;

    setResult({
      oldMonthly: oldBreakdown.total,
      newMonthly: newBreakdown.total,
      yearlySaving,
      estimatedKwh: kwh,
      oldBreakdown,
      newBreakdown,
    });
  };

  const savingPct = result && result.oldMonthly > 0
    ? Math.round(((result.oldMonthly - result.newMonthly) / result.oldMonthly) * 100)
    : 0;

  return (
    <div className="overflow-hidden rounded-[22px] border border-[#ECEEF2] bg-white">
      {/* Header */}
      <div className="relative overflow-hidden bg-[#0B0F1A] px-6 py-5">
        <div className="absolute -right-[40px] -top-[70px] h-[180px] w-[180px] rounded-full bg-[radial-gradient(circle,#6286ED_0%,transparent_68%)] opacity-[.36]" />
        <div className="relative">
          <h3 className="text-lg font-semibold text-white">{t("calculator")}</h3>
          <p className="mt-1 font-mono text-[11px] tracking-[.04em] text-[#87A3F1]">
            {region.providerName} → トクスルでんき
          </p>
        </div>
      </div>

      <div className="p-6">
        <div className="grid gap-6 md:grid-cols-2">
          {/* Left: Inputs */}
          <div className="space-y-4">
            {/* Ampere selector (only for non-minimum-fee regions) */}
            {!region.isMinimumFee && (
              <div>
                <label className="mb-1.5 block text-sm font-medium text-ink-2">
                  {t("selectAmpere")}
                </label>
                <div className="flex gap-2">
                  {ampereOptions.map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setAmpere(a)}
                      className={`flex-1 rounded-[11px] border py-2 font-mono text-sm font-semibold transition-colors ${
                        ampere === a
                          ? "border-accent bg-accent/5 text-accent"
                          : "border-[#ECEEF2] text-ink-3 hover:border-accent/40"
                      }`}
                    >
                      {a}A
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input mode tabs */}
            <div>
              <div className="mb-2 flex rounded-[11px] bg-line-soft p-1">
                <button
                  type="button"
                  onClick={() => { setInputMode("bill"); setResult(null); }}
                  className={`flex-1 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                    inputMode === "bill"
                      ? "bg-white text-ink shadow-sm"
                      : "text-ink-3"
                  }`}
                >
                  {t("inputByBill")}
                </button>
                <button
                  type="button"
                  onClick={() => { setInputMode("kwh"); setResult(null); }}
                  className={`flex-1 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                    inputMode === "kwh"
                      ? "bg-white text-ink shadow-sm"
                      : "text-ink-3"
                  }`}
                >
                  {t("inputByKwh")}
                </button>
              </div>

              {inputMode === "bill" ? (
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-ink-2">
                    {t("monthlyBill")}
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      value={monthlyBill}
                      onChange={(e) => { setMonthlyBill(e.target.value); setResult(null); }}
                      placeholder="8,000"
                      className="h-[52px] w-full rounded-[13px] border border-line bg-page py-3 pl-12 pr-4 font-mono text-lg outline-none transition placeholder:text-[#A6AEBB] focus:border-accent focus:ring-2 focus:ring-accent/15"
                    />
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-ink-3">
                      {t("unit")}
                    </span>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-ink-2">
                    {t("monthlyKwh")}
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      value={monthlyKwh}
                      onChange={(e) => { setMonthlyKwh(e.target.value); setResult(null); }}
                      placeholder="300"
                      className="h-[52px] w-full rounded-[13px] border border-line bg-page px-4 py-3 pr-16 font-mono text-lg outline-none transition placeholder:text-[#A6AEBB] focus:border-accent focus:ring-2 focus:ring-accent/15"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-sm text-ink-3">
                      kWh
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Calculate button */}
            <button
              type="button"
              onClick={handleCalc}
              className="w-full rounded-[13px] bg-accent py-3.5 text-[15px] font-semibold text-white transition hover:-translate-y-px hover:bg-accent-dark"
            >
              {t("calculate")}
            </button>
          </div>

          {/* Right: Results */}
          <div className="flex flex-col justify-center">
            {result ? (
              <div className="space-y-4">
                {/* Monthly comparison */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-[16px] bg-page p-4 text-center">
                    <div className="mb-1 font-mono text-[10px] uppercase tracking-[.08em] text-ink-3">{t("oldProvider")}</div>
                    <div className="text-xs font-medium text-ink-3">{t("monthly")}</div>
                    <div className="mt-1 font-mono text-xl font-semibold text-ink-2">
                      <span className="text-sm">{t("unit")}</span>{result.oldMonthly.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-[16px] bg-accent/[.06] p-4 text-center">
                    <div className="mb-1 font-mono text-[10px] uppercase tracking-[.08em] text-accent">{t("newProvider")}</div>
                    <div className="text-xs font-medium text-accent/70">{t("monthly")}</div>
                    <div className="mt-1 font-mono text-xl font-semibold text-accent">
                      <span className="text-sm">{t("unit")}</span>{result.newMonthly.toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="rounded-[13px] bg-line-soft p-3">
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-ink-3">{t("newProvider")}</span>
                    <span className="font-mono font-semibold text-ok">-{savingPct}%</span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-badge bg-[#E2E6EC]">
                    <div
                      className="h-full rounded-badge bg-ok transition-all duration-500"
                      style={{ width: `${Math.max(0, 100 - savingPct)}%` }}
                    />
                  </div>
                </div>

                {/* Yearly savings (big highlight) */}
                <div className="relative overflow-hidden rounded-[20px] bg-ok p-5 text-center text-white">
                  <div className="absolute -right-[30px] -top-[40px] h-[140px] w-[140px] rounded-full bg-white/[.12]" />
                  <div className="relative">
                    <div className="font-mono text-[11px] uppercase tracking-[.08em] text-white/80">{t("yearlySavings")}</div>
                    <div className="mt-1 font-mono text-4xl font-bold">
                      <span className="text-lg">{t("unit")}</span>{result.yearlySaving.toLocaleString()}
                    </div>
                    <div className="mt-1 text-sm text-white/75">
                      ({t("monthly")}: {t("unit")}{(result.oldMonthly - result.newMonthly).toLocaleString()} × 12)
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-[16px] border border-dashed border-line py-10 text-center">
                <svg className="h-14 w-14 text-[#D5DAE2]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                <p className="mt-3 text-sm text-ink-3">{t("resultPlaceholder")}</p>
              </div>
            )}
          </div>
        </div>

        {/* ── Calculation Breakdown ── */}
        {result && (
          <div className="mt-6 border-t border-line-soft pt-6">
            <h4 className="mb-1 font-mono text-[11px] uppercase tracking-[.08em] text-ink-2">{t("breakdownTitle")}</h4>
            {inputMode === "bill" && (
              <p className="mb-3 text-xs text-ink-3">
                {t("estimatedUsage").replace("{n}", String(result.estimatedKwh))}
              </p>
            )}

            <div className="mt-3 grid gap-4 md:grid-cols-2">
              {/* Old provider */}
              <div className="rounded-[16px] border border-[#ECEEF2] bg-page p-4">
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink-2">
                  {region.providerName}
                  {result.oldBreakdown.basicFeeLabel && (
                    <span className="font-normal text-ink-3">
                      ({result.oldBreakdown.basicFeeLabel})
                    </span>
                  )}
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-ink-3">
                      {region.isMinimumFee ? t("minimumFee") : t("basicFee")}
                    </span>
                    <span className="font-mono font-medium text-ink-2">
                      ￥{result.oldBreakdown.basicFee.toLocaleString("ja-JP", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  {result.oldBreakdown.tiers.map((tier, i) => (
                    <div key={i} className="flex justify-between gap-2">
                      <span className="text-ink-3">
                        {tier.label}
                        <span className="ml-1 text-[#A6AEBB]">
                          {tier.kwh}kWh × ￥{tier.unitPrice}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono font-medium text-ink-2">
                        ￥{tier.cost.toLocaleString("ja-JP", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-3">
                      {t("renewableSurcharge")}
                      <span className="ml-1 text-[#A6AEBB]">
                        {result.oldBreakdown.surcharge.kwh}kWh × ￥{result.oldBreakdown.surcharge.unitPrice}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono font-medium text-ink-2">
                      ￥{result.oldBreakdown.surcharge.cost.toLocaleString("ja-JP", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-line-soft pt-1.5 font-semibold">
                    <span className="text-ink-2">{t("breakdownTotal")}</span>
                    <span className="font-mono text-ink">
                      {t("unit")}{result.oldBreakdown.total.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* New provider */}
              <div className="rounded-[16px] border border-accent/20 bg-accent/5 p-4">
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-accent">
                  トクスルでんき
                  {result.newBreakdown.basicFeeLabel && (
                    <span className="font-normal text-accent/60">
                      ({result.newBreakdown.basicFeeLabel})
                    </span>
                  )}
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-ink-3">{t("basicFee")}</span>
                    <span className="font-mono font-medium text-accent">
                      ￥{result.newBreakdown.basicFee.toLocaleString("ja-JP", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  {result.newBreakdown.tiers.map((tier, i) => (
                    <div key={i} className="flex justify-between gap-2">
                      <span className="text-ink-3">
                        {tier.label}
                        <span className="ml-1 text-[#A6AEBB]">
                          {tier.kwh}kWh × ￥{tier.unitPrice}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono font-medium text-accent">
                        ￥{tier.cost.toLocaleString("ja-JP", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-3">
                      {t("renewableSurcharge")}
                      <span className="ml-1 text-[#A6AEBB]">
                        {result.newBreakdown.surcharge.kwh}kWh × ￥{result.newBreakdown.surcharge.unitPrice}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono font-medium text-accent">
                      ￥{result.newBreakdown.surcharge.cost.toLocaleString("ja-JP", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  {result.newBreakdown.capacityCharge != null && result.newBreakdown.capacityCharge > 0 && (
                    <div className="flex justify-between gap-2">
                      <span className="text-ink-3">{t("capacityCharge")}</span>
                      <span className="shrink-0 font-mono font-medium text-accent">
                        ￥{result.newBreakdown.capacityCharge.toLocaleString("ja-JP", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-accent/20 pt-1.5 font-semibold">
                    <span className="text-accent">{t("breakdownTotal")}</span>
                    <span className="font-mono text-accent">
                      {t("unit")}{result.newBreakdown.total.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
