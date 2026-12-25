import { getTranslations, setRequestLocale } from "next-intl/server";
import CompanyContacts from "@/components/layout/CompanyContacts";
import OrderButtons from "@/components/shop/OrderButtons";
import PageHeading from "@/components/shop/PageHeading";
import { localizedAlternates } from "@/lib/seo";
import { getCompany, getFaqs } from "@/lib/simcard";

type Props = { params: { locale: string } };

export async function generateMetadata({ params: { locale } }: Props) {
  const t = await getTranslations({ locale, namespace: "Pages" });
  return {
    title: t("contact"),
    alternates: localizedAlternates(locale, "/lien-he"),
  };
}

export default async function ContactPage({ params: { locale } }: Props) {
  setRequestLocale(locale);
  const [t, tShop, company, faqs] = await Promise.all([
    getTranslations({ locale, namespace: "Pages" }),
    getTranslations({ locale, namespace: "Shop" }),
    getCompany(),
    getFaqs(locale),
  ]);

  return (
    <div className="flex flex-col gap-10">
      <PageHeading title={t("contactTitle")} description={tShop("contactDesc")} />
      <OrderButtons />
      <CompanyContacts company={company} />
      {faqs.length > 0 && (
        <section className="max-w-[760px]">
          <h2 className="mb-4 text-[22px] font-semibold tracking-[-.02em] text-ink">
            {tShop("faq")}
          </h2>
          <div className="divide-y divide-line-soft border-y border-line-soft">
            {faqs.map((faq) => (
              <details key={faq.id} className="py-4">
                <summary className="cursor-pointer text-[15px] font-semibold text-ink">
                  {faq.question}
                </summary>
                <p className="mt-3 whitespace-pre-line text-[15px] leading-[1.7] text-ink-2">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
