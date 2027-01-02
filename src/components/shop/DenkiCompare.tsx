"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Zap } from "lucide-react";
import FlashNote from "./FlashNote";
import JapanRegionMap from "./JapanRegionMap";
import { yen } from "@/lib/format";
import { REGIONS } from "@/lib/regions";
import { apiLang, type Flash } from "@/lib/simcard";

type Gift = { id: number; title: string };

type Comparison = {
  amperage: number | null;
  amperageOptions: number[];
  kwh: number;
  generalGifts: Gift[];
  plans: {
    productId: number;
    name: string;
    company: string;
    total: number;
    diffFromBest: number;
    allowSwitch: boolean;
    gifts: Gift[];
    flash: Flash | null;
  }[];
};

/** Monthly cost per electricity plan, calculated by the SimCard server. */
export default function DenkiCompare() {
  const t = useTranslations("Shop");
  const prices = useTranslations("ElecPrice");
  const locale = useLocale();
  const [region, setRegion] = useState("tokyo");
  const [moveType, setMoveType] = useState("");
  const [unit, setUnit] = useState<"bill" | "kwh">("bill");
  const [usage, setUsage] = useState("8000");
  const [amperage, setAmperage] = useState(30);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Comparison | null>(null);

  async function request(ampere: number): Promise<Response> {
    const query = new URLSearchParams({
      regionKey: region,
      amperage: String(ampere),
      [unit]: usage,
      moveType,
      lang: apiLang(locale),
    });
    return fetch(`/api/simcard/denki/compare?${query}`);
  }

  async function compare(ampere: number) {
    setBusy(true);
    setError("");
    setAmperage(ampere);
    try {
      const res = await request(ampere);
      const body = await res.json();
      if (res.ok) {
        setResult(body);
      } else {
        setResult(null);
        setError(
          t(
            body.code === "bill_not_invertible"
              ? "enterKwhInstead"
              : body.code === "invalid_request"
                ? "checkUsage"
                : "tryAgain",
          ),
        );
      }
    } catch {
      setResult(null);
      setError(t("tryAgain"));
    } finally {
      setBusy(false);
    }
  }

  const label = "mb-1.5 block text-sm font-medium text-ink-2";
  const field =
    "h-[52px] w-full rounded-[13px] border border-line bg-page px-4 text-base text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15";

  function selectRegion(key: string) {
    setRegion(key);
    setResult(null);
  }

  return (
    <>
      <section className="mt-14">
        <h2 className="font-mono text-xs uppercase tracking-[.16em] text-[#9AA3B2]">
          {t("region")}
        </h2>
        <div className="mt-7 grid gap-8 md:grid-cols-2">
          <div className="grid grid-cols-2 content-start gap-2">
            {REGIONS.map(([key, ja, latin]) => {
              const active = key === region;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectRegion(key)}
                  className={`flex min-w-0 items-center gap-3 rounded-[14px] border px-3 py-3 text-left transition-all sm:px-4 ${
                    active
                      ? "border-accent bg-accent/5"
                      : "border-[#E7EBF4] bg-white hover:border-accent/40"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                      active
                        ? "bg-accent text-white"
                        : "bg-line-soft text-ink-3"
                    }`}
                  >
                    {ja.charAt(0)}
                  </span>
                  <span
                    className={`min-w-0 text-[14.5px] font-semibold leading-tight ${active ? "text-accent" : "text-ink"}`}
                  >
                    {locale === "ja" ? ja : latin}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="hidden items-center justify-center rounded-[22px] border border-[#E7EBF4] bg-white p-6 md:flex">
            <JapanRegionMap activeRegion={region} onSelect={selectRegion} />
          </div>
        </div>
      </section>

      <section className="mt-14 overflow-hidden rounded-[22px] border border-[#E7EBF4] bg-white">
        <div className="relative overflow-hidden bg-[#0E2450] px-6 py-5">
          <div className="absolute -right-[40px] -top-[70px] h-[180px] w-[180px] rounded-full bg-[radial-gradient(circle,#6286ED_0%,transparent_68%)] opacity-[.36]" />
          <h2 className="relative text-lg font-semibold text-white">
            {t("denkiTitle")}
          </h2>
        </div>
        <div className="grid gap-8 p-5 sm:p-6 lg:grid-cols-[360px_1fr]">
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              compare(amperage);
            }}
            className="flex min-w-0 flex-col gap-4 self-start"
          >
            <label>
              <span className={label}>{t("moveType")}</span>
              <select
                value={moveType}
                onChange={(e) => setMoveType(e.target.value)}
                className={field}
              >
                <option value="">{t("moveUnknown")}</option>
                <option value="move_in">{t("moveIn")}</option>
                <option value="switch">{t("moveSwitch")}</option>
              </select>
            </label>
            <div className="relative flex rounded-[11px] bg-line-soft p-1">
              <span
                aria-hidden
                className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-[8px] bg-white shadow-sm transition-transform duration-200 ${unit === "kwh" ? "translate-x-full" : ""}`}
              />
              {(["bill", "kwh"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={unit === option}
                  onClick={() => {
                    setUnit(option);
                    setUsage("");
                    setResult(null);
                  }}
                  className={`relative min-w-0 flex-1 rounded-[8px] px-3 py-2 text-xs font-semibold transition-colors ${
                    unit === option
                      ? "text-ink"
                      : "text-ink-3"
                  }`}
                >
                  {prices(option === "bill" ? "inputByBill" : "inputByKwh")}
                </button>
              ))}
            </div>
            <label>
              <span className={label}>
                {t(unit === "bill" ? "usageBill" : "usageKwh")}
              </span>
              <input
                type="number"
                min={1}
                max={unit === "bill" ? 1_000_000 : 10_000}
                step={unit === "bill" ? 1 : "any"}
                required
                value={usage}
                placeholder={unit === "bill" ? "8000" : "300"}
                onChange={(e) => setUsage(e.target.value)}
                className={`${field} font-mono text-lg placeholder:text-[#A6AEBB]`}
              />
            </label>
            <button
              disabled={busy}
              className="w-full rounded-[13px] bg-accent py-3.5 text-[15px] font-semibold text-white transition hover:-translate-y-px hover:bg-accent-dark disabled:opacity-50"
            >
              {t("compare")}
            </button>
          </form>

          <div className="min-w-0" aria-live="polite" aria-busy={busy}>
            {error && <p className="text-[15px] text-danger">{error}</p>}
            {!result && !error && (
              <div className="flex h-full flex-col items-center justify-center rounded-[16px] border border-dashed border-line px-5 py-10 text-center">
                <Zap className="h-12 w-12 text-[#D5DAE2]" strokeWidth={1.2} />
                <p className="mt-3 text-sm text-ink-3">{t("compareHint")}</p>
              </div>
            )}
            {result && (
              <>
                {result.amperageOptions.length > 0 && (
                  <>
                    <span className={label}>{t("amperage")}</span>
                    <div className="mb-4 flex flex-wrap gap-2">
                      {result.amperageOptions.map((option) => (
                        <button
                          key={option}
                          type="button"
                          disabled={busy}
                          aria-pressed={option === result.amperage}
                          onClick={() => compare(option)}
                          className={`min-w-[52px] flex-1 rounded-[11px] border py-2 font-mono text-sm font-semibold transition-colors ${
                            option === result.amperage
                              ? "border-accent bg-accent/5 text-accent"
                              : "border-[#E7EBF4] text-ink-3 hover:border-accent/40"
                          }`}
                        >
                          {option}A
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <p className="mb-3 text-xs text-ink-3">
                  {t("estimateFor", { kwh: result.kwh })}
                </p>
                {result.generalGifts.map((gift) => (
                  <p key={gift.id} className="mb-3 text-sm text-ok">
                    {gift.title}
                  </p>
                ))}
                {result.plans.length === 0 && (
                  <p className="text-[15px] text-ink">{t("noPlans")}</p>
                )}
                <ol className="flex flex-col gap-2.5">
                  {result.plans.map((plan) => (
                    <li key={plan.productId}>
                      <Link
                        href={`/${locale}/san-pham/electricity/${plan.productId}`}
                        prefetch={false}
                        className={`flex items-center justify-between gap-4 rounded-[14px] border px-4 py-3.5 transition-colors sm:px-5 ${
                          plan.diffFromBest === 0
                            ? "border-accent/20 bg-accent/5 hover:border-accent"
                            : "border-[#E7EBF4] hover:border-accent/40"
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block text-[14.5px] font-semibold leading-snug text-ink">
                            {plan.name}
                          </span>
                          {!plan.allowSwitch && (
                            <span className="mt-1 block text-[12.5px] text-ink-3">
                              {t("moveInOnly")}
                            </span>
                          )}
                          {plan.gifts.map((gift) => (
                            <span
                              key={gift.id}
                              className="mt-1 block text-[12.5px] text-ok"
                            >
                              {gift.title}
                            </span>
                          ))}
                          {plan.flash && <FlashNote flash={plan.flash} />}
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block font-mono text-lg font-semibold text-ink">
                            {yen(plan.total)}
                          </span>
                          <span
                            className={`block font-mono text-[11px] ${plan.diffFromBest === 0 ? "font-semibold text-ok" : "text-ink-3"}`}
                          >
                            {plan.diffFromBest === 0
                              ? t("cheapest")
                              : `+${yen(plan.diffFromBest)}`}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
