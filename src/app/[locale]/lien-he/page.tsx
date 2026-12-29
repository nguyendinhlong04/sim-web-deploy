import { getTranslations, setRequestLocale } from "next-intl/server";
import { ChevronDown } from "lucide-react";
import CompanyContacts from "@/components/layout/CompanyContacts";
import OrderButtons from "@/components/shop/OrderButtons";
import PageHeading from "@/components/shop/PageHeading";
import { pageMetadata } from "@/lib/page-metadata";
import { getCompany, getFaqs } from "@/lib/simcard";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata(props: Props) {
  const { locale } = await props.params;
  const [t, shop] = await Promise.all([
    getTranslations({ locale, namespace: "Pages" }),
    getTranslations({ locale, namespace: "Shop" }),
  ]);
  return pageMetadata({
    locale,
    path: "/lien-he",
    title: t("contact"),
    description: shop("contactDesc"),
  });
}

export default async function ContactPage(props: Props) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const [t, tShop, company, faqs] = await Promise.all([
    getTranslations({ locale, namespace: "Pages" }),
    getTranslations({ locale, namespace: "Shop" }),
    getCompany(),
    getFaqs(locale),
  ]);

  return (
    <section>
      <PageHeading
        eyebrow={t("contact")}
        title={t("contactTitle")}
        description={tShop("contactDesc")}
      />
      <div className="mt-9 grid items-start gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-10">
        <CompanyContacts company={company} />
        <div className="flex min-w-0 flex-col gap-8">
          <div className="rounded-[22px] border border-[#E7EBF4] bg-white p-6 sm:p-[30px]">
            <h2 className="mb-5 text-[20px] font-semibold tracking-[-.01em] text-ink">
              {t("contactFormTitle")}
            </h2>
            <OrderButtons />
          </div>
          {faqs.length > 0 && (
            <div>
              <h2 className="font-mono text-xs uppercase tracking-[.16em] text-[#9AA3B2]">
                {t("dienFaq")}
              </h2>
              <div className="mt-5 divide-y divide-[#F4F5F8] overflow-hidden rounded-[18px] border border-[#E7EBF4] bg-white">
                {faqs.map((faq) => (
                  <details key={faq.id} className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-[15px] font-medium text-ink [&::-webkit-details-marker]:hidden">
                      <span className="min-w-0">{faq.question}</span>
                      <ChevronDown
                        className="h-5 w-5 shrink-0 text-[#9AA3B2] transition-transform group-open:rotate-180"
                        strokeWidth={2}
                      />
                    </summary>
                    <p className="whitespace-pre-line px-5 pb-5 text-sm leading-[1.65] text-ink-2">
                      {faq.answer}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
