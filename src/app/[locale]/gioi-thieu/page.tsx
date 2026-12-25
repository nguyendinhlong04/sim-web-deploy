import { cache } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import CompanyContacts from "@/components/layout/CompanyContacts";
import PageHeading from "@/components/shop/PageHeading";
import { localizedAlternates } from "@/lib/seo";
import { getCompany, getContentPage } from "@/lib/simcard";

type Props = { params: { locale: string } };

// Staff write this page in SimCard under the slug "about", as for the app.
const loadAbout = cache((locale: string) => getContentPage(locale, "about"));

export async function generateMetadata({ params: { locale } }: Props) {
  const t = await getTranslations({ locale, namespace: "Pages" });
  return {
    title: (await loadAbout(locale))?.title ?? t("about"),
    alternates: localizedAlternates(locale, "/gioi-thieu"),
  };
}

export default async function AboutPage({ params: { locale } }: Props) {
  setRequestLocale(locale);
  const [t, about, company] = await Promise.all([
    getTranslations({ locale, namespace: "Footer" }),
    loadAbout(locale),
    getCompany(),
  ]);

  return (
    <div className="flex flex-col gap-10">
      <PageHeading
        title={about?.title ?? company.name}
        description={about ? undefined : t("tagline")}
      />
      {about && (
        <p className="max-w-[720px] whitespace-pre-line text-[17px] leading-[1.75] text-ink">
          {about.body}
        </p>
      )}
      <CompanyContacts company={company} />
    </div>
  );
}
