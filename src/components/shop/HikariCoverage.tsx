"use client";

import { FormEvent, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { shake } from "@/lib/motion";
import { apiLang } from "@/lib/simcard";

type Coverage = {
  prefecture: string;
  city: string;
  town: string;
  speeds: {
    speed: string;
    status: "available" | "partial" | "unavailable" | "unknown";
  }[];
};

/** Postal-code check, answered by the same rules as the customer app. */
export default function HikariCoverage({ productId }: { productId: number }) {
  const t = useTranslations("Shop");
  const locale = useLocale();
  const [postalCode, setPostalCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [coverage, setCoverage] = useState<Coverage | null>(null);

  async function check(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setCoverage(null);
    try {
      const query = new URLSearchParams({
        productId: String(productId),
        postalCode,
        lang: apiLang(locale),
      });
      const res = await fetch(`/api/simcard/hikari/coverage-check?${query}`);
      if (res.ok) setCoverage(await res.json());
      else {
        shake(document.getElementById("hikari-postal"));
        setError(
          t(
            res.status === 400 || res.status === 404
              ? "postalNotFound"
              : "tryAgain",
          ),
        );
      }
    } catch {
      setError(t("tryAgain"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={check}
      className="rounded-[18px] border border-accent/[.14] bg-accent/5 p-5 lg:border-white lg:bg-white"
    >
      <label htmlFor="hikari-postal" className="text-sm font-semibold text-ink">
        {t("checkArea")}
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="hikari-postal"
          value={postalCode}
          onChange={(e) => setPostalCode(e.target.value)}
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="123-4567"
          required
          className="h-12 min-w-0 flex-1 rounded-[13px] border border-line bg-white px-3 text-base text-ink outline-none focus:border-accent"
        />
        <button
          disabled={busy}
          className="h-12 shrink-0 rounded-[13px] bg-accent px-5 text-sm font-semibold text-white transition-colors hover:bg-accent-dark disabled:opacity-50"
        >
          {t("check")}
        </button>
      </div>
      <div aria-live="polite" className="text-sm">
        {error && <p className="mt-3 text-danger">{error}</p>}
        {coverage && (
          <div className="rise mt-3 text-ink-2">
            <p>
              {coverage.prefecture}
              {coverage.city}
              {coverage.town}
            </p>
            {coverage.speeds.map(({ speed, status }) => (
              <p key={speed} className="mt-1 text-ink">
                <b className="font-semibold">{speed}</b>: {t(`area_${status}`)}
              </p>
            ))}
          </div>
        )}
      </div>
    </form>
  );
}
