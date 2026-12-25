"use client";

import { FormEvent, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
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
      else
        setError(
          t(res.status === 400 || res.status === 404 ? "postalNotFound" : "tryAgain")
        );
    } catch {
      setError(t("tryAgain"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={check} className="rounded-input bg-line-soft p-4">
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
          className="h-11 min-w-0 flex-1 rounded-input border border-line bg-white px-3 text-base text-ink outline-none focus:border-accent"
        />
        <button
          disabled={busy}
          className="h-11 rounded-input bg-ink px-5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {t("check")}
        </button>
      </div>
      <div aria-live="polite" className="text-sm">
        {error && <p className="mt-3 text-danger">{error}</p>}
        {coverage && (
          <div className="mt-3 text-ink-2">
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
