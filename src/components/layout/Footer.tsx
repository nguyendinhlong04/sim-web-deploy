import { useTranslations } from "next-intl";
import Link from "next/link";
import Image from "next/image";
import { ChevronRight } from "lucide-react";
import FooterAppLinks from "./FooterAppLinks";
import { categoryPath } from "@/lib/format";
import type { Category, Company } from "@/lib/simcard";

type FooterProps = {
  locale: string;
  company: Company;
  categories: Category[];
};

export default function Footer({ locale, company, categories }: FooterProps) {
  const t = useTranslations("Footer");
  const tShop = useTranslations("Shop");
  const tNav = useTranslations("Nav");
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#0E2450]">
      <div className="mx-auto flex w-full max-w-container flex-col justify-between gap-10 px-4 pb-9 pt-12 sm:px-8 md:flex-row md:items-start">
        <div className="max-w-[300px]">
          <div className="flex items-center gap-2.5">
            {company.logoUrl ? (
              <Image
                src={company.logoUrl}
                alt={company.name}
                width={27}
                height={27}
                className="h-[27px] w-auto object-contain brightness-0 invert"
              />
            ) : (
              <span className="flex h-[27px] w-[27px] items-center justify-center rounded-lg bg-accent">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-white" />
              </span>
            )}
            <span className="text-[17px] font-semibold tracking-[-.02em] text-white">
              {company.name}
            </span>
          </div>
          <p className="mt-3.5 text-[13.5px] leading-relaxed text-white/75">
            {t("tagline")}
          </p>
          <Link
            href={`/${locale}/gioi-thieu`}
            prefetch={false}
            className="mt-5 flex items-center justify-between gap-3 rounded-[10px] border border-white/15 bg-white/[.08] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/[.14]"
          >
            {t("about", { name: company.name })}
            <ChevronRight
              className="h-[18px] w-[18px] shrink-0 text-[#7FC8E8]"
              strokeWidth={2.2}
            />
          </Link>
        </div>

        <div className="flex flex-col gap-10 sm:flex-row sm:gap-16">
          <nav
            aria-label={tShop("categories")}
            className="flex flex-col gap-[11px]"
          >
            <span className="font-mono text-[10.5px] uppercase tracking-[.08em] text-[#7FC8E8]">
              {tShop("categories")}
            </span>
            {categories.map(({ key, name }) => (
              <Link
                key={key}
                href={categoryPath(locale, key)}
                prefetch={false}
                className="text-sm text-white/80 transition-colors hover:text-white"
              >
                {name}
              </Link>
            ))}
            <Link
              href={`/${locale}/tin-tuc`}
              className="text-sm text-white/80 transition-colors hover:text-white"
            >
              {tNav("news")}
            </Link>
            <Link
              href={`/${locale}/tuyen-dung`}
              prefetch={false}
              className="text-sm text-white/80 transition-colors hover:text-white"
            >
              {tNav("careers")}
            </Link>
          </nav>

          <div className="flex flex-col gap-[11px]">
            <span className="font-mono text-[10.5px] uppercase tracking-[.08em] text-[#7FC8E8]">
              {t("contact")}
            </span>
            {company.hotline && (
              <span className="text-sm text-white/80">{company.hotline}</span>
            )}
            {company.email && (
              <span className="text-sm text-white/80">{company.email}</span>
            )}
            {company.address && (
              <span className="text-sm text-white/80">{company.address}</span>
            )}
            {company.links.map((link) => (
              <a
                key={link.label}
                href={link.url}
                target="_blank"
                rel="noopener"
                className="text-sm text-white/80 transition-colors hover:text-white"
              >
                {link.label}
              </a>
            ))}
            <Link
              href={`/${locale}/lien-he`}
              className="text-sm text-white/80 transition-colors hover:text-white"
            >
              {tNav("contact")}
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-container px-4 pb-9 sm:px-8">
        <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-[22px]">
          <span className="font-mono text-[11px] text-white/60">
            © {year} {company.name}
          </span>
          <FooterAppLinks />
        </div>
      </div>
    </footer>
  );
}
