import { useTranslations } from "next-intl";
import Link from "next/link";
import Image from "next/image";
import { GET_APP_URL, type Company } from "@/lib/simcard";

type FooterProps = {
  locale: string;
  company: Company;
};

export default function Footer({ locale, company }: FooterProps) {
  const t = useTranslations("Footer");
  const tNav = useTranslations("Nav");
  const tShop = useTranslations("Shop");
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line-soft bg-surface">
      <div className="mx-auto flex w-full max-w-container flex-col justify-between gap-10 px-4 pb-9 pt-12 sm:px-8 md:flex-row md:items-start">
        <div className="max-w-[300px]">
          <div className="flex items-center gap-2.5">
            {company.logoUrl ? (
              <Image
                src={company.logoUrl}
                alt={company.name}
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
              {company.name}
            </span>
          </div>
          <p className="mt-3.5 text-[13.5px] leading-relaxed text-ink-3">
            {t("tagline")}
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
              href={`/${locale}/san-pham/sim`}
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
            {company.hotline && (
              <span className="text-sm text-ink-2">{company.hotline}</span>
            )}
            {company.email && (
              <span className="text-sm text-ink-2">{company.email}</span>
            )}
            {company.address && (
              <span className="text-sm text-ink-2">{company.address}</span>
            )}
            {company.links.map((link) => (
              <a
                key={link.label}
                href={link.url}
                target="_blank"
                rel="noopener"
                className="text-sm text-ink-2 transition-colors hover:text-ink"
              >
                {link.label}
              </a>
            ))}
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
            © {year} {company.name}
          </span>
          <a
            href={GET_APP_URL}
            target="_blank"
            rel="noopener"
            className="text-sm font-semibold text-accent hover:text-accent-dark"
          >
            {tShop("getApp")}
          </a>
        </div>
      </div>
    </footer>
  );
}
