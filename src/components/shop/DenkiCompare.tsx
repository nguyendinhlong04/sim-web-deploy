"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import FlashNote from "./FlashNote";
import OrderButtons from "./OrderButtons";
import { yen } from "@/lib/format";
import { apiLang, type Flash } from "@/lib/simcard";

// Keys understood by /denki/compare, with the names the app shows.
const REGIONS: [key: string, ja: string, latin: string][] = [
  ["hokkaido", "北海道", "Hokkaido"],
  ["tohoku", "東北", "Tohoku"],
  ["tokyo", "東京", "Tokyo (Kanto)"],
  ["chubu", "中部", "Chubu"],
  ["hokuriku", "北陸", "Hokuriku"],
  ["kansai", "関西", "Kansai"],
  ["chugoku", "中国", "Chugoku"],
  ["shikoku", "四国", "Shikoku"],
  ["kyushu", "九州", "Kyushu"],
  ["okinawa", "沖縄", "Okinawa"],
];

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

const fieldClass =
  "mt-1.5 h-12 w-full rounded-input border border-line bg-white px-3 text-base text-ink outline-none focus:border-accent";

/** Monthly cost per electricity plan, calculated by the SimCard server. */
export default function DenkiCompare() {
  const t = useTranslations("Shop");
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
                : "tryAgain"
          )
        );
      }
    } catch {
      setResult(null);
      setError(t("tryAgain"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[360px_1fr]">
      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          compare(amperage);
        }}
        className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5"
      >
        <label className="text-sm font-medium text-ink-2">
          {t("region")}
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className={fieldClass}
          >
            {REGIONS.map(([key, ja, latin]) => (
              <option key={key} value={key}>
                {locale === "ja" ? ja : latin}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-ink-2">
          {t("moveType")}
          <select
            value={moveType}
            onChange={(e) => setMoveType(e.target.value)}
            className={fieldClass}
          >
            <option value="">{t("moveUnknown")}</option>
            <option value="move_in">{t("moveIn")}</option>
            <option value="switch">{t("moveSwitch")}</option>
          </select>
        </label>
        <label className="text-sm font-medium text-ink-2">
          {t("usageBy")}
          <select
            value={unit}
            onChange={(e) => {
              setUnit(e.target.value as "bill" | "kwh");
              setUsage("");
            }}
            className={fieldClass}
          >
            <option value="bill">{t("usageBill")}</option>
            <option value="kwh">{t("usageKwh")}</option>
          </select>
        </label>
        <label className="text-sm font-medium text-ink-2">
          {unit === "bill" ? t("usageBill") : t("usageKwh")}
          <input
            type="number"
            min={1}
            max={unit === "bill" ? 1_000_000 : 10_000}
            step={unit === "bill" ? 1 : "any"}
            required
            value={usage}
            onChange={(e) => setUsage(e.target.value)}
            className={fieldClass}
          />
        </label>
        <button
          disabled={busy}
          className="h-12 rounded-[13px] bg-accent text-[15px] font-semibold text-white transition-colors hover:bg-accent-dark disabled:opacity-50"
        >
          {t("compare")}
        </button>
      </form>

      <div aria-live="polite" aria-busy={busy}>
        {error && <p className="text-[15px] text-danger">{error}</p>}
        {!result && !error && (
          <p className="text-[15px] text-ink-2">{t("compareHint")}</p>
        )}
        {result && (
          <>
            {result.amperageOptions.length > 0 && (
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="mr-1 text-sm text-ink-2">{t("amperage")}</span>
                {result.amperageOptions.map((option) => (
                  <button
                    key={option}
                    type="button"
                    disabled={busy}
                    aria-pressed={option === result.amperage}
                    onClick={() => compare(option)}
                    className={`min-h-[40px] rounded-input border px-3 text-sm font-medium ${
                      option === result.amperage
                        ? "border-accent bg-accent/5 text-accent"
                        : "border-line bg-surface text-ink-2"
                    }`}
                  >
                    {option}A
                  </button>
                ))}
              </div>
            )}
            <p className="mb-4 text-sm text-ink-2">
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
            <ol className="divide-y divide-line-soft rounded-card border border-line bg-surface">
              {result.plans.map((plan) => (
                <li key={plan.productId}>
                  <Link
                    href={`/${locale}/san-pham/electricity/${plan.productId}`}
                    prefetch={false}
                    className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-page"
                  >
                    <span>
                      <span className="block text-[15px] font-semibold text-ink">
                        {plan.name}
                      </span>
                      {!plan.allowSwitch && (
                        <span className="mt-1 block text-[13px] text-ink-2">
                          {t("moveInOnly")}
                        </span>
                      )}
                      {plan.gifts.map((gift) => (
                        <span key={gift.id} className="mt-1 block text-[13px] text-ok">
                          {gift.title}
                        </span>
                      ))}
                      {plan.flash && <FlashNote flash={plan.flash} />}
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-lg font-semibold text-ink">
                        {yen(plan.total)}
                        <span className="text-xs font-medium text-ink-2">
                          {t("perMonth")}
                        </span>
                      </span>
                      <span className="block text-[13px] text-ink-2">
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
        <div className="mt-6">
          <OrderButtons chatDraft={t("denkiChatDraft")} />
        </div>
      </div>
    </div>
  );
}
