import { useTranslations } from "next-intl";
import Link from "next/link";
import Image from "next/image";
import type { SiteConfigProps } from "./Header";

type FooterCategory = { slug: string; name: string };

type FooterProps = {
  siteConfig: SiteConfigProps;
  locale: string;
  categories: FooterCategory[];
};

export default function Footer({ siteConfig, locale }: FooterProps) {
  const t = useTranslations("Footer");
  const tNav = useTranslations("Nav");
  const displayName = siteConfig.companyName || t("company");
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line-soft bg-surface">
      <div className="mx-auto flex w-full max-w-container flex-col justify-between gap-10 px-4 pb-9 pt-12 sm:px-8 md:flex-row md:items-start">
        <div className="max-w-[300px]">
          <div className="flex items-center gap-2.5">
            {siteConfig.logoUrl ? (
              <Image
                src={siteConfig.logoUrl}
                alt={displayName}
                width={27}
                height={27}
                className="h-[27px] w-auto object-contain"
              />
            ) : (
              <span className="flex h-[27px] w-[27px] items-center justify-center rounded-lg bg-accent">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-white" />
              </span>
            )}
            <span className="text-[17px] font-semibold tracking-[-.02em] text-ink">
              {displayName}
            </span>
          </div>
          <p className="mt-3.5 text-[13.5px] leading-relaxed text-ink-3">
            {siteConfig.companyDesc || t("tagline")}
          </p>
        </div>

        <div className="flex flex-col gap-10 sm:flex-row sm:gap-16">
          <nav aria-label={t("services")} className="flex flex-col gap-[11px]">
            <span className="font-mono text-[10.5px] uppercase tracking-[.08em] text-[#B0B7C2]">
              {t("services")}
            </span>
            <Link
              href={`/${locale}/dien`}
              className="text-sm text-ink-2 transition-colors hover:text-ink"
            >
              {tNav("electric")}
            </Link>
            <Link
              href={`/${locale}/sim-the`}
              className="text-sm text-ink-2 transition-colors hover:text-ink"
            >
              {tNav("sim")}
            </Link>
            <Link
              href={`/${locale}/san-pham`}
              className="text-sm text-ink-2 transition-colors hover:text-ink"
            >
              {tNav("products")}
            </Link>
            <Link
              href={`/${locale}/tin-tuc`}
              className="text-sm text-ink-2 transition-colors hover:text-ink"
            >
              {tNav("news")}
            </Link>
          </nav>

          <div className="flex flex-col gap-[11px]">
            <span className="font-mono text-[10.5px] uppercase tracking-[.08em] text-[#B0B7C2]">
              {t("contact")}
            </span>
            {siteConfig.companyPhone && (
              <span className="text-sm text-ink-2">{siteConfig.companyPhone}</span>
            )}
            {siteConfig.companyEmail && (
              <span className="text-sm text-ink-2">{siteConfig.companyEmail}</span>
            )}
            {siteConfig.companyAddress && (
              <span className="text-sm text-ink-2">{siteConfig.companyAddress}</span>
            )}
            <Link
              href={`/${locale}/lien-he`}
              className="text-sm text-ink-2 transition-colors hover:text-ink"
            >
              {tNav("contact")}
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-container px-4 pb-9 sm:px-8">
        <div className="flex items-center justify-between border-t border-line-soft pt-[22px]">
          <span className="font-mono text-[11px] text-[#A6AEBB]">
            © {year} {displayName}
          </span>
          <Link
            href="/admin"
            prefetch={false}
            className="font-mono text-[11px] text-[#A6AEBB] transition-colors hover:text-ink"
          >
            {tNav("admin")}
          </Link>
        </div>
      </div>
    </footer>
  );
}
