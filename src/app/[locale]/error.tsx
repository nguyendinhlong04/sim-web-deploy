"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";

export default function LocaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("ErrorPage");
  const locale = useLocale();

  useEffect(() => {
    console.error("[app] segment error:", error);
  }, [error]);

  return (
    <section className="flex flex-col items-center px-4 py-16 text-center sm:py-24">
      <div className="font-mono text-xs uppercase tracking-[.16em] text-danger">
        {t("eyebrow")}
      </div>
      <div className="mt-8 flex h-16 w-16 items-center justify-center rounded-[18px] bg-danger/10 text-danger">
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 9v4M12 17h.01" />
          <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
        </svg>
      </div>
      <h1 className="mt-6 max-w-[560px] text-balance text-3xl font-semibold tracking-[-.03em] text-ink sm:text-4xl">
        {t("title")}
      </h1>
      <p className="mt-4 max-w-[480px] text-[15px] leading-relaxed text-ink-2">
        {t("desc")}
      </p>
      {error.digest && (
        <p className="mt-3 font-mono text-[11px] tracking-[.04em] text-ink-3">
          {error.digest}
        </p>
      )}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-[13px] bg-accent px-7 py-3.5 text-[14.5px] font-semibold text-white transition-all duration-200 hover:-translate-y-px hover:bg-accent-dark"
        >
          {t("retry")}
        </button>
        <Link
          href={`/${locale}`}
          className="rounded-[13px] border border-[#E2E5EA] bg-white px-7 py-3.5 text-[14.5px] font-semibold text-ink transition-colors hover:border-ink"
        >
          {t("backHome")}
        </Link>
      </div>
    </section>
  );
}
