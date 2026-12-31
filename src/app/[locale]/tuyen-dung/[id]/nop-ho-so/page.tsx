import Link from "next/link";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import ApplyForm from "@/components/recruit/ApplyForm";
import { countryName, jobPath } from "@/lib/format";
import { pageMetadata } from "@/lib/page-metadata";
import { getCompany, getJob } from "@/lib/simcard";

type Props = { params: Promise<{ locale: string; id: string }> };

// Codes SimCard accepts (RecruitRules.Nationalities), plus "other".
const NATIONALITIES = ["vn", "jp", "ph", "mm", "id", "th", "br"];

export function generateStaticParams() {
  return [];
}

export async function generateMetadata(props: Props) {
  const { locale, id } = await props.params;
  const [t, job] = await Promise.all([
    getTranslations({ locale, namespace: "Recruit" }),
    getJob(locale, id),
  ]);
  if (!job) return {};
  return pageMetadata({
    locale,
    path: `/tuyen-dung/${id}/nop-ho-so`,
    title: `${t("apply")}: ${job.text.title}`,
    unlisted: true,
  });
}

export default async function ApplyPage(props: Props) {
  const { locale, id } = await props.params;
  setRequestLocale(locale);
  const [t, messages, company, job] = await Promise.all([
    getTranslations({ locale, namespace: "Recruit" }),
    getMessages(),
    getCompany(),
    getJob(locale, id),
  ]);
  if (!job) notFound();
  const title = job.text.title ?? "";

  return (
    <NextIntlClientProvider
      locale={locale}
      messages={{ Recruit: messages.Recruit }}
    >
      <div className="mx-auto w-full max-w-[560px]">
        <ApplyForm
          jobId={job.id}
          jobTitle={title}
          shopName={company.name}
          askResidence={job.askResidence}
          nationalities={[
            ...NATIONALITIES.map((code) => ({
              value: code,
              label: countryName(code, locale),
            })),
            { value: "other", label: t("n_other") },
          ]}
          heading={
            <>
              <Link
                href={jobPath(locale, id)}
                className="text-[15px] text-accent hover:underline"
              >
                ← {title}
              </Link>
              <h1 className="mt-3 text-[30px] font-semibold leading-[1.18] tracking-[-.03em] text-ink">
                {t("apply")}
              </h1>
            </>
          }
        />
      </div>
    </NextIntlClientProvider>
  );
}
