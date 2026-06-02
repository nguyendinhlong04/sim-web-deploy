import { useTranslations } from "next-intl";
import Link from "next/link";
import type { SiteConfigProps } from "./Header";

type FooterCategory = { slug: string; name: string };

type FooterProps = {
  siteConfig: SiteConfigProps;
  locale: string;
  categories: FooterCategory[];
};

export default function Footer({ siteConfig, locale, categories }: FooterProps) {
  const t = useTranslations("Footer");
  const tNav = useTranslations("Nav");

  return (
    <footer className="mt-16 border-t border-gray-200 bg-white">
      <div className="mx-auto grid w-full max-w-6xl gap-6 px-6 py-10 text-sm text-gray-600 sm:grid-cols-2 md:grid-cols-4">
        <div>
          <div className="text-base font-semibold text-gray-900">
            {siteConfig.companyName || t("company")}
          </div>
          <p className="mt-2">{siteConfig.companyAddress || t("address")}</p>
        </div>

        <nav aria-label={tNav("products")}>
          <div className="text-base font-semibold text-gray-900">
            {tNav("products")}
          </div>
          <ul className="mt-2 space-y-1.5">
            {categories.slice(0, 6).map((cat) => (
              <li key={cat.slug}>
                <Link
                  href={`/${locale}/san-pham/${cat.slug}`}
                  className="transition hover:text-red-600"
                >
                  {cat.name}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href={`/${locale}/san-pham`}
                className="font-medium text-red-600 transition hover:text-red-700"
              >
                {tNav("products")}
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/sim-the`}
                className="transition hover:text-red-600"
              >
                {tNav("sim")}
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/dien`}
                className="transition hover:text-red-600"
              >
                {tNav("electric")}
              </Link>
            </li>
          </ul>
        </nav>

        <div>
          <div className="text-base font-semibold text-gray-900">
            {t("contact")}
          </div>
          <p className="mt-2">{siteConfig.companyPhone || t("phone")}</p>
          <p>{siteConfig.companyEmail || t("email")}</p>
          <ul className="mt-2 space-y-1.5">
            <li>
              <Link
                href={`/${locale}/gioi-thieu`}
                className="transition hover:text-red-600"
              >
                {tNav("about")}
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/tin-tuc`}
                className="transition hover:text-red-600"
              >
                {tNav("news")}
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/lien-he`}
                className="transition hover:text-red-600"
              >
                {tNav("contact")}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <div className="text-base font-semibold text-gray-900">
            {t("follow")}
          </div>
          <p className="mt-2">Facebook · Zalo · LinkedIn</p>
        </div>
      </div>
    </footer>
  );
}
