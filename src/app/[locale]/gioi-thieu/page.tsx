import { cache } from "react";
import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import CompanyContacts from "@/components/layout/CompanyContacts";
import { pageMetadata } from "@/lib/page-metadata";
import { getCompany, getContentPage } from "@/lib/simcard";

type Props = { params: { locale: string } };

// Staff write this page in SimCard under the slug "about", as for the app.
const loadAbout = cache((locale: string) => getContentPage(locale, "about"));

export async function generateMetadata({ params: { locale } }: Props) {
  const [t, footer, about] = await Promise.all([
    getTranslations({ locale, namespace: "Pages" }),
    getTranslations({ locale, namespace: "Footer" }),
    loadAbout(locale),
  ]);
  return pageMetadata({
    locale,
    path: "/gioi-thieu",
    title: about?.title ?? t("about"),
    description: footer("tagline"),
  });
}

export default async function AboutPage({ params: { locale } }: Props) {
  setRequestLocale(locale);
  const [t, footer, home, about, company] = await Promise.all([
    getTranslations({ locale, namespace: "Pages" }),
    getTranslations({ locale, namespace: "Footer" }),
    getTranslations({ locale, namespace: "Home" }),
    loadAbout(locale),
    getCompany(),
  ]);

  return (
    <div>
      <section className="pt-4 text-center sm:pt-8">
        <div className="font-mono text-xs uppercase tracking-[.16em] text-accent">
          {t("about")}
        </div>
        <h1 className="mx-auto mt-4 max-w-[760px] text-balance text-[32px] font-semibold leading-[1.08] tracking-[-.03em] text-ink sm:text-[48px]">
          {about?.title ?? company.name}
        </h1>
        <p className="mx-auto mt-5 max-w-[620px] text-[16px] leading-[1.62] text-ink-2 sm:text-[18px]">
          {footer("tagline")}
        </p>
      </section>
      <section className="mt-14 grid items-start gap-10 lg:grid-cols-2 lg:gap-14">
        <div className="relative overflow-hidden rounded-[24px] bg-[#0E2450] p-7 sm:p-[34px]">
          <div className="absolute -right-10 -top-[50px] h-[220px] w-[220px] rounded-full bg-[radial-gradient(circle,#6286ED_0%,transparent_68%)] opacity-[.34]" />
          <div className="relative">
            <div className="font-mono text-[10.5px] uppercase tracking-[.1em] text-[#87A3F1]">
              {home("aboutTitle")}
            </div>
            <h2 className="mt-3.5 text-balance text-[24px] font-semibold leading-[1.18] tracking-[-.025em] text-white sm:text-[30px]">
              {home("aboutHeadline")}
            </h2>
            <p className="mt-[18px] whitespace-pre-line text-[15.5px] leading-[1.7] text-[#AEB6C6]">
              {about?.body ?? home("aboutDesc")}
            </p>
            <Link
              href={`/${locale}/lien-he`}
              className="mt-7 inline-flex items-center gap-2 rounded-[13px] bg-white px-6 py-3.5 text-[15px] font-semibold text-[#0E2450] transition-transform duration-200 hover:-translate-y-px"
            >
              {home("ctaButton")}
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
        <CompanyContacts company={company} />
      </section>
    </div>
  );
}
