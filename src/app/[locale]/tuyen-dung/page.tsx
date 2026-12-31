import { getTranslations, setRequestLocale } from "next-intl/server";
import AskInChat from "@/components/recruit/AskInChat";
import JobList from "@/components/recruit/JobList";
import PageHeading from "@/components/shop/PageHeading";
import { countryName, jobPath, shopDate } from "@/lib/format";
import { pageMetadata } from "@/lib/page-metadata";
import { getCompany, getJobs } from "@/lib/simcard";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata(props: Props) {
  const { locale } = await props.params;
  const [t, nav] = await Promise.all([
    getTranslations({ locale, namespace: "Recruit" }),
    getTranslations({ locale, namespace: "Nav" }),
  ]);
  return pageMetadata({
    locale,
    path: "/tuyen-dung",
    title: nav("careers"),
    description: t("intro"),
  });
}

export default async function CareersPage(props: Props) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const [t, nav, company, jobs] = await Promise.all([
    getTranslations({ locale, namespace: "Recruit" }),
    getTranslations({ locale, namespace: "Nav" }),
    getCompany(),
    getJobs(locale),
  ]);
  // Japan first, then Vietnam.
  const countries = [...new Set(jobs.map((job) => job.workCountry))].sort();

  return (
    <section>
      <PageHeading
        eyebrow={nav("careers")}
        title={t("title", { name: company.name })}
        description={t("intro")}
      />
      {jobs.length > 0 ? (
        <JobList
          allLabel={t("all")}
          viewLabel={t("view")}
          countries={countries.map((code) => ({
            code,
            name: countryName(code, locale),
          }))}
          counts={Object.fromEntries(
            ["", ...countries].map((code) => [
              code,
              t("count", {
                count: jobs.filter((j) => !code || j.workCountry === code)
                  .length,
              }),
            ]),
          )}
          jobs={jobs.map((job) => ({
            id: job.id,
            country: job.workCountry,
            href: jobPath(locale, job.id),
            title: job.text.title ?? "",
            location: job.text.location,
            salary: job.text.salary,
            type: t(job.employmentType),
            level:
              job.japaneseLevel === "none"
                ? t("levelNone")
                : t("levelFrom", { level: job.japaneseLevel.toUpperCase() }),
            deadline:
              job.deadline &&
              t("until", {
                date: shopDate(`${job.deadline}T00:00:00+09:00`, locale),
              }),
          }))}
        />
      ) : (
        <div className="mt-9 flex flex-col items-start gap-5 rounded-[22px] border border-[#E7EBF4] bg-white p-6 sm:p-7">
          <p className="text-[15px] leading-[1.6] text-ink-2">{t("empty")}</p>
          <AskInChat>{t("chat")}</AskInChat>
        </div>
      )}
    </section>
  );
}
