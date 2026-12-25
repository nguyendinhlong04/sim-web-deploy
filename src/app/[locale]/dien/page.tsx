import { getTranslations, setRequestLocale } from "next-intl/server";
import DenkiCompare from "@/components/shop/DenkiCompare";
import PageHeading from "@/components/shop/PageHeading";
import { localizedAlternates } from "@/lib/seo";

type Props = { params: { locale: string } };

export async function generateMetadata({ params: { locale } }: Props) {
  const t = await getTranslations({ locale, namespace: "Shop" });
  return {
    title: t("denkiTitle"),
    description: t("denkiDesc"),
    alternates: localizedAlternates(locale, "/dien"),
  };
}

export default async function ElectricityPage({ params: { locale } }: Props) {
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Shop" });
  return (
    <div className="flex flex-col gap-8">
      <PageHeading title={t("denkiTitle")} description={t("denkiDesc")} />
      <DenkiCompare />
    </div>
  );
}
