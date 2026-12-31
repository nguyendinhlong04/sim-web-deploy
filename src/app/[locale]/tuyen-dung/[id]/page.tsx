import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Clock, MapPin, Wallet } from "lucide-react";
import ShareButtons from "@/components/posts/ShareButtons";
import AskInChat from "@/components/recruit/AskInChat";
import { JobTags } from "@/components/recruit/JobTags";
import { COMPANY_NAME } from "@/lib/company";
import { jobPath, shopDate } from "@/lib/format";
import { pageMetadata } from "@/lib/page-metadata";
import { getCompany, getJob } from "@/lib/simcard";

type Props = { params: Promise<{ locale: string; id: string }> };

const loadJob = cache(getJob);

/** Working conditions, in the order they are shown. */
const CONDITIONS = [
  "salary",
  "contract",
  "probation",
  "location",
  "locationChange",
  "dutyChange",
  "hours",
  "overtime",
  "holidays",
  "insurance",
  "smoking",
] as const;

// Built and cached on first visit (see the layout).
export function generateStaticParams() {
  return [];
}

export async function generateMetadata(props: Props) {
  const { locale, id } = await props.params;
  const job = await loadJob(locale, id);
  if (!job) return {};
  return pageMetadata({
    locale,
    path: `/tuyen-dung/${id}`,
    title: job.text.title ?? undefined,
    description: [job.text.location, job.text.salary]
      .filter(Boolean)
      .join(" · "),
  });
}

export default async function JobPage(props: Props) {
  const { locale, id } = await props.params;
  setRequestLocale(locale);
  const [t, company, job] = await Promise.all([
    getTranslations({ locale, namespace: "Recruit" }),
    getCompany(),
    loadJob(locale, id),
  ]);
  if (!job) notFound();

  const title = job.text.title ?? "";
  const rows: [string, string | null][] = [
    [t("f_type"), t(job.employmentType)],
    [t("f_headcount"), job.headcount ? String(job.headcount) : null],
    ...CONDITIONS.map((key): [string, string | null] => [
      t(`f_${key}`),
      job.text[key],
    ]),
    // The company in company.ts is the Japanese one.
    [
      t("f_employer"),
      job.workCountry === "jp"
        ? [`${COMPANY_NAME} (${company.name})`, company.address]
            .filter(Boolean)
            .join("\n")
        : company.name,
    ],
  ];

  return (
    <article>
      <Link
        href={`/${locale}/tuyen-dung`}
        className="text-[15px] text-accent hover:underline"
      >
        ← {t("back")}
      </Link>
      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
        <div className="min-w-0">
          <JobTags
            type={t(job.employmentType)}
            level={
              job.japaneseLevel === "none"
                ? t("levelNone")
                : t("levelFrom", { level: job.japaneseLevel.toUpperCase() })
            }
          />
          <h1 className="mt-4 text-[30px] font-semibold leading-[1.18] tracking-[-.03em] text-ink md:text-[38px]">
            {title}
          </h1>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-ink-2">
            {(
              [
                [MapPin, job.text.location],
                [Wallet, job.text.salary],
                [
                  Clock,
                  job.deadline &&
                    t("until", {
                      date: shopDate(`${job.deadline}T00:00:00+09:00`, locale),
                    }),
                ],
              ] as const
            ).map(
              ([Icon, text], i) =>
                text && (
                  <li key={i} className="flex min-w-0 items-start gap-2">
                    <Icon
                      className="mt-1 h-4 w-4 shrink-0 text-accent"
                      aria-hidden
                    />
                    {text}
                  </li>
                ),
            )}
          </ul>
        </div>

        <aside className="rounded-[22px] border border-[#E7EBF4] bg-white p-6 lg:sticky lg:top-24 lg:row-span-2">
          <h2 className="text-[20px] font-semibold tracking-[-.01em] text-ink">
            {t("apply")}
          </h2>
          <p className="mt-2.5 text-[15px] leading-[1.6] text-ink-2">
            {t("applyHint")}
          </p>
          <div className="mt-4 flex flex-col gap-3 [&_button]:sm:w-full">
            <Link
              href={`${jobPath(locale, id)}/nop-ho-so`}
              prefetch={false}
              className="flex min-h-12 items-center justify-center rounded-[14px] bg-accent px-6 py-3 text-center text-[15px] font-semibold text-white transition-colors duration-200 hover:bg-accent-dark"
            >
              {t("applyCta")}
            </Link>
            <AskInChat draft={t("chatDraft", { title })}>
              {t("askChat")}
            </AskInChat>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-4">
            <span className="text-sm text-ink-2">{t("share")}</span>
            <ShareButtons url={jobPath(locale, id)} title={title} />
          </div>
        </aside>

        <div className="flex min-w-0 flex-col gap-8 rounded-[22px] border border-[#E7EBF4] bg-white p-5 sm:p-7">
          <Section title={t("f_duties")}>
            <Lines text={job.text.duties} />
          </Section>
          {job.text.requirements && (
            <Section title={t("f_requirements")}>
              <Lines text={job.text.requirements} />
            </Section>
          )}
          <Section title={t("conditions")}>
            <dl className="mt-2 divide-y divide-line-soft text-[15px] leading-[1.55]">
              {rows.map(
                ([label, value]) =>
                  value && (
                    <div
                      key={label}
                      className="grid gap-x-6 gap-y-0.5 py-3.5 sm:grid-cols-[200px_minmax(0,1fr)]"
                    >
                      <dt className="text-ink-2">{label}</dt>
                      <dd className="whitespace-pre-line break-words text-ink">
                        {value}
                      </dd>
                    </div>
                  ),
              )}
            </dl>
          </Section>
        </div>
      </div>
    </article>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="text-[22px] font-semibold leading-snug tracking-[-.02em] text-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Staff write one point per line, sometimes with their own bullet. */
function Lines({ text }: { text: string | null }) {
  const lines = (text ?? "")
    .split("\n")
    .map((line) => line.replace(/^\s*[-•・*]\s*/, "").trim())
    .filter(Boolean);
  return (
    <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5 text-base leading-[1.6] text-[#3F4754]">
      {lines.map((line, i) => (
        <li key={i} className="break-words">
          {line}
        </li>
      ))}
    </ul>
  );
}
