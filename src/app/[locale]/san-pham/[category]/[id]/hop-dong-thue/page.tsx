import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ChevronDown } from "lucide-react";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { setPageLocale } from "@/i18n/page-locale";
import { productPath, shopDate, yen } from "@/lib/format";
import { pageMetadata } from "@/lib/page-metadata";
import { apiLang, getRentalContract, type ContractBlock } from "@/lib/simcard";

type Props = {
  params: Promise<{ locale: string; category: string; id: string }>;
};

// Built and cached on first visit (see the layout).
export function generateStaticParams() {
  return [];
}

async function loadContract(locale: string, id: string) {
  const contract = /^\d{1,9}$/.test(id)
    ? await getRentalContract(locale, id)
    : null;
  if (!contract) notFound();
  return contract;
}

export async function generateMetadata(props: Props) {
  const { locale, category, id } = await props.params;
  const contract = await loadContract(locale, id);
  const t = await getTranslations({ locale, namespace: "Rental" });
  return pageMetadata({
    locale,
    path: `/san-pham/${category}/${id}/hop-dong-thue`,
    title: `${t("contractTitle")}: ${contract.device.name}`,
    description: t("previewNote"),
    unlisted: true,
  });
}

const PANEL = "rounded-[18px] border border-[#E7EBF4] bg-white p-5 lg:p-8";
const PANEL_TITLE =
  "text-lg font-semibold tracking-[-.02em] text-ink lg:text-[22px]";

/** The rental contract to read before renting, as in the customer app. */
export default async function RentalContractPage(props: Props) {
  const { locale, category, id } = await props.params;
  setPageLocale(locale);
  const contract = await loadContract(locale, id);
  const [t, shop] = await Promise.all([
    getTranslations({ locale, namespace: "Rental" }),
    getTranslations({ locale, namespace: "Shop" }),
  ]);
  const { company, device, terms } = contract;
  const { minMonths } = terms;
  const term =
    minMonths &&
    (minMonths % 12 === 0
      ? t("years", { count: minMonths / 12 })
      : t("months", { count: minMonths }));

  const summary = [
    [
      t("lessor"),
      company.brand ? `${company.name} (${company.brand})` : company.name,
    ],
    [t("device"), device.name],
    [t("fee"), `${yen(terms.monthlyFee)}${shop("perMonth")}`],
    [t("first"), yen(terms.firstPayment)],
    terms.billingDay && [
      t("billing"),
      terms.firstBillingDate
        ? t("billingFrom", {
            day: terms.billingDay,
            date: shopDate(terms.firstBillingDate, locale),
          })
        : t("billingDay", { day: terms.billingDay }),
    ],
    [
      t("term"),
      term
        ? terms.minEndDate
          ? t("untilExpected", {
              months: term,
              date: shopDate(terms.minEndDate, locale),
            })
          : term
        : t("noTerm"),
    ],
    term && [
      t("cancelFee"),
      terms.cancelFee
        ? t("cancelOnce", { amount: yen(terms.cancelFee) })
        : t("noCancelFee"),
    ],
    terms.trialDays > 0 && [
      t("trial"),
      t("trialDays", { n: terms.trialDays }),
    ],
  ].filter((row) => !!row) as [string, string][];

  return (
    <article className="mx-auto w-full max-w-[760px]">
      <Breadcrumb
        items={[
          {
            label: device.name,
            href: productPath(locale, { categoryKey: category, id: Number(id) }),
          },
          { label: t("contractTitle") },
        ]}
      />
      <h1 className="mt-5 text-[26px] font-semibold leading-[1.15] tracking-[-.025em] text-ink sm:text-[32px]">
        {contract.title}
      </h1>
      <p className="mt-3 text-[14px] leading-[1.6] text-ink-2">
        {t("previewNote")}
      </p>

      <div className="mt-7 flex flex-col gap-5">
        <section className={PANEL}>
          <h2 className={PANEL_TITLE}>{t("summary")}</h2>
          <dl className="mt-3 divide-y divide-line-soft">
            {summary.map(([label, value]) => (
              <div
                key={label}
                className="flex items-baseline justify-between gap-6 py-3 text-sm"
              >
                <dt className="max-w-[45%] shrink-0 text-ink-2">{label}</dt>
                <dd className="min-w-0 break-words text-right font-medium text-ink">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {contract.mustKnow.length > 0 && (
          <section className={PANEL}>
            <h2 className={PANEL_TITLE}>
              {t("mustKnow", { n: contract.mustKnow.length })}
            </h2>
            <ol className="mt-4 flex flex-col gap-3.5">
              {contract.mustKnow.map((text, i) => (
                <li key={text} className="flex items-start gap-3">
                  <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-danger/[.09] text-[13px] font-semibold text-danger">
                    {i + 1}
                  </span>
                  <span className="min-w-0 pt-[3px] text-sm leading-[1.55] text-[#3F4754]">
                    {text}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section className={PANEL}>
          <h2 className={PANEL_TITLE}>{t("full")}</h2>
          <ContractText blocks={contract.body} />
          {apiLang(locale) !== "ja" && (
            <details className="group mt-7 border-t border-line-soft pt-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                {t("original")}
                <ChevronDown
                  className="h-5 w-5 shrink-0 text-[#9AA3B2] transition-transform group-open:rotate-180"
                  strokeWidth={2}
                />
              </summary>
              <div lang="ja">
                <ContractText blocks={contract.bodyJa} />
              </div>
            </details>
          )}
        </section>
      </div>
    </article>
  );
}

function ContractText({ blocks }: { blocks: ContractBlock[] }) {
  return blocks.map(({ type, text }, i) =>
    type === "h2" ? (
      <h3 key={i} className="mt-6 text-[15px] font-semibold text-ink">
        {text}
      </h3>
    ) : (
      <p
        key={i}
        className="mt-2 whitespace-pre-line text-sm leading-[1.7] text-[#3F4754]"
      >
        {type === "li" && "• "}
        {text}
      </p>
    ),
  );
}
