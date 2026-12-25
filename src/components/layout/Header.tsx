import Link from "next/link";
import Image from "next/image";
import { useTranslations } from "next-intl";
import LanguageSwitcher from "./LanguageSwitcher";
import MobileNav from "./MobileNav";
import NavLinks from "./NavLinks";
import { navLinks } from "./nav-links";
import type { Company } from "@/lib/simcard";

type HeaderProps = {
  locale: string;
  company: Company;
};

export default function Header({ locale, company }: HeaderProps) {
  const t = useTranslations("Nav");
  const links = navLinks(locale, t);

  return (
    <>
      {/* Utility bar */}
      {(company.address || company.hotline) && (
        <div className="border-b border-line-soft bg-surface">
          <div className="mx-auto flex w-full max-w-container items-center justify-between gap-6 px-4 py-2 font-mono text-[11px] tracking-[.04em] text-ink-3 sm:px-8">
            <span className="hidden truncate sm:inline">{company.address}</span>
            {company.hotline && (
              <a
                href={`tel:${company.hotline}`}
                className="shrink-0 hover:text-ink"
              >
                {company.hotline}
              </a>
            )}
          </div>
        </div>
      )}

      {/* Main nav */}
      <header className="sticky top-0 z-40 border-b border-line-soft bg-page/90 backdrop-blur-[10px]">
        <div className="mx-auto flex w-full max-w-container items-center justify-between px-4 py-4 sm:px-8">
          <Link href={`/${locale}`} className="flex items-center gap-[11px]">
            {company.logoUrl ? (
              <Image
                src={company.logoUrl}
                alt={company.name}
                width={30}
                height={30}
                className="h-[30px] w-auto object-contain"
                priority
              />
            ) : (
              <span className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-accent">
                <span className="h-[11px] w-[11px] rounded-[3.5px] bg-white" />
              </span>
            )}
            <span className="text-[17px] font-semibold tracking-[-.02em] text-ink sm:text-[19px]">
              {company.name}
            </span>
          </Link>

          <NavLinks links={links} />

          <div className="hidden items-center gap-4 lg:flex">
            <LanguageSwitcher />
            <Link
              href={`/${locale}/lien-he`}
              prefetch={false}
              className="rounded-[11px] bg-accent px-[18px] py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-px hover:bg-accent-dark"
            >
              {t("contact")}
            </Link>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <LanguageSwitcher />
            <MobileNav locale={locale} />
          </div>
        </div>
      </header>
    </>
  );
}
