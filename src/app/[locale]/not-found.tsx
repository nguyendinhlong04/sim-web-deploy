import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

export default async function LocaleNotFound() {
  const [locale, t] = await Promise.all([
    getLocale(),
    getTranslations("NotFound"),
  ]);

  return (
    <section className="flex flex-col items-center px-4 py-16 text-center sm:py-24">
      <div className="font-mono text-xs uppercase tracking-[.16em] text-accent">
        {t("eyebrow")}
      </div>
      <div className="mt-6 select-none font-mono text-[96px] font-semibold leading-none tracking-[-.04em] text-line sm:text-[140px]">
        404
      </div>
      <h1 className="mt-6 max-w-[560px] text-balance text-3xl font-semibold tracking-[-.03em] text-ink sm:text-4xl">
        {t("title")}
      </h1>
      <p className="mt-4 max-w-[480px] text-[15px] leading-relaxed text-ink-2">
        {t("desc")}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href={`/${locale}`}
          className="rounded-[13px] bg-accent px-7 py-3.5 text-[14.5px] font-semibold text-white transition-all duration-200 hover:-translate-y-px hover:bg-accent-dark"
        >
          {t("backHome")}
        </Link>
        <Link
          href={`/${locale}/san-pham`}
          className="rounded-[13px] border border-[#E2E5EA] bg-white px-7 py-3.5 text-[14.5px] font-semibold text-ink transition-colors hover:border-ink"
        >
          {t("browseProducts")}
        </Link>
      </div>
    </section>
  );
}
