import { cache, type ReactNode } from "react";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ChevronRight,
  ExternalLink,
  Eye,
  Phone,
  Smartphone,
  Target,
  Wifi,
  Zap,
} from "lucide-react";
import CopyButton from "@/components/layout/CopyButton";
import FadeIn from "@/components/ui/FadeIn";
import { COMPANY_NAME, COMPANY_SITE, LEGAL_LINKS } from "@/lib/company";
import { shopDate } from "@/lib/format";
import { pageMetadata } from "@/lib/page-metadata";
import { SITE_URL } from "@/lib/seo";
import { apiLang, getCompany, getContentPage, type Company } from "@/lib/simcard";

type Props = { params: Promise<{ locale: string }> };

const VALUES = ["v1", "v2", "v3", "v4"] as const;
const ECOSYSTEM = [
  { key: "telecom", Icon: Wifi, tone: "bg-[#EAF6FB] text-[#2BA8CF]" },
  { key: "energy", Icon: Zap, tone: "bg-[#FDF4E3] text-[#E8A13C]" },
  { key: "devices", Icon: Smartphone, tone: "bg-[#EAF0FE] text-accent" },
] as const;
const STATS = ["staff", "customers", "founded", "carriers"] as const;
const HISTORY = ["h1", "h2", "h3", "h4"] as const;
const LEGAL = ["privacy", "terms", "dataDeletion"] as const;

const CARD = "rounded-[16px] border border-[#E7EBF4] bg-white";
const HEADING =
  "text-[17px] font-bold tracking-[-.01em] text-ink lg:text-[22px]";
const REVEAL =
  "motion-reduce:!transform-none motion-reduce:!opacity-100 motion-reduce:!transition-none";

// Staff write this page in SimCard under the slug "about", as for the app.
const loadAbout = cache((locale: string) => getContentPage(locale, "about"));

export async function generateMetadata(props: Props) {
  const { locale } = await props.params;
  const [t, footer, about] = await Promise.all([
    getTranslations({ locale, namespace: "About" }),
    getTranslations({ locale, namespace: "Footer" }),
    loadAbout(locale),
  ]);
  return pageMetadata({
    locale,
    path: "/gioi-thieu",
    title: about?.title || t("title"),
    description: footer("tagline"),
  });
}

/**
 * Same sections and words as the app's "About SKY MOBILE" screen. Text that
 * staff write in SimCard replaces the introduction, as it does in the app.
 */
export default async function AboutPage(props: Props) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const [t, about, company] = await Promise.all([
    getTranslations({ locale, namespace: "About" }),
    loadAbout(locale),
    getCompany(),
  ]);

  return (
    <div className="flex flex-col gap-7 lg:gap-12">
      <section className="relative overflow-hidden rounded-[16px] bg-[linear-gradient(155deg,#0E2450,#1E63D0)] px-5 py-8 sm:px-9 sm:py-11 lg:px-12 lg:py-14">
        <span className="absolute -right-10 -top-9 h-[180px] w-[180px] rounded-full bg-white/[.06] lg:h-[300px] lg:w-[300px]" />
        <span className="absolute -bottom-16 right-11 h-[130px] w-[130px] rounded-full bg-[#35C3E3]/[.18] lg:right-52 lg:h-[190px] lg:w-[190px]" />
        <div className="relative">
          {company.logoUrl && (
            <Image
              src={company.logoUrl}
              alt=""
              width={44}
              height={44}
              className="h-9 w-auto object-contain brightness-0 invert lg:h-11"
            />
          )}
          <div className="mt-5 text-xs font-bold tracking-[.12em] text-[#7FC8E8]">
            {company.name}
          </div>
          <h1 className="mt-2.5 max-w-[760px] text-balance text-[26px] font-bold leading-[1.35] tracking-[-.01em] text-white lg:text-[40px]">
            {about ? about.title || t("title") : `“${t("slogan")}”`}
          </h1>
        </div>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-2 lg:gap-6">
        <CompanyCard company={company} locale={locale} />
        {about ? (
          <section className={`${CARD} p-5 lg:p-7`}>
            {about.updatedAt && (
              <p className="mb-3 text-[13px] text-ink-3">
                {t("updatedOn", { date: shopDate(about.updatedAt, locale) })}
              </p>
            )}
            <p className="whitespace-pre-line break-words text-[15px] leading-[1.7] text-ink-2">
              {about.body}
            </p>
          </section>
        ) : (
          <div className="flex flex-col gap-5 lg:gap-6">
            <InfoCard
              icon={<Eye className="h-5 w-5" strokeWidth={1.9} />}
              tone="bg-[#EAF2FE] text-accent"
              title={t("visionTitle")}
              text={t("vision")}
            />
            <InfoCard
              icon={<Target className="h-5 w-5" strokeWidth={1.9} />}
              tone="bg-[#EAF6FB] text-[#2BA8CF]"
              title={t("missionTitle")}
              text={t("mission")}
            />
          </div>
        )}
      </div>

      {!about && <Introduction locale={locale} />}

      <section>
        <h2 className={HEADING}>{t("legalTitle")}</h2>
        <div
          className={`${CARD} mt-3 divide-y divide-line-soft overflow-hidden lg:mt-4 lg:grid lg:grid-cols-3 lg:divide-x lg:divide-y-0`}
        >
          {LEGAL.map((key) => (
            <a
              key={key}
              href={
                key === "dataDeletion"
                  ? `${LEGAL_LINKS[key]}?lang=${apiLang(locale)}`
                  : LEGAL_LINKS[key]
              }
              target="_blank"
              rel="noopener"
              className="flex min-h-[52px] items-center justify-between gap-3 px-5 py-3.5 text-[15px] font-semibold text-ink transition-colors hover:text-accent"
            >
              {t(key)}
              <ChevronRight
                className="h-[18px] w-[18px] shrink-0 text-ink-3"
                strokeWidth={2}
                aria-hidden
              />
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}

async function CompanyCard({
  company,
  locale,
}: {
  company: Company;
  locale: string;
}) {
  const t = await getTranslations({ locale, namespace: "About.company" });
  return (
    <section className={`${CARD} px-5 pb-1.5 pt-5 lg:px-7 lg:pb-3 lg:pt-7`}>
      <h2 className="text-[17px] font-bold text-ink lg:text-xl">
        {t("title")}
      </h2>
      <dl className="mt-1.5 divide-y divide-line-soft">
        <Row label={t("brand")}>{company.name}</Row>
        <Row label={t("owner")}>
          <span lang="ja">{COMPANY_NAME}</span>
        </Row>
        {company.address && (
          <Row
            label={t("address")}
            action={
              <CopyButton
                text={company.address}
                label={t("copy")}
                doneLabel={t("copied")}
              />
            }
          >
            <span lang="ja" className="whitespace-pre-line">
              {company.address}
            </span>
          </Row>
        )}
        {company.hotline && (
          <Row
            label={t("phone")}
            href={`tel:${company.hotline}`}
            icon={<Phone className="h-[17px] w-[17px]" strokeWidth={2} />}
          >
            {company.hotline}
          </Row>
        )}
        <Row
          label={t("storeSite")}
          href={`/${locale}`}
          icon={<ExternalLink className="h-[17px] w-[17px]" strokeWidth={2} />}
        >
          {siteLabel(SITE_URL)}
        </Row>
        <Row
          label={t("companySite")}
          href={COMPANY_SITE}
          external
          icon={<ExternalLink className="h-[17px] w-[17px]" strokeWidth={2} />}
        >
          {siteLabel(COMPANY_SITE)}
        </Row>
      </dl>
    </section>
  );
}

const siteLabel = (url: string) => url.replace(/^https?:\/\//, "");

function Row({
  label,
  href,
  external = false,
  icon,
  action,
  children,
}: {
  label: string;
  href?: string;
  external?: boolean;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <dt className="text-[13px] text-ink-2">{label}</dt>
        <dd className="mt-0.5 break-words text-[15px] font-bold leading-[1.5] text-ink">
          {href ? (
            <a
              href={href}
              {...(external && { target: "_blank", rel: "noopener" })}
              className="-my-2 flex items-center justify-between gap-3 py-2 text-accent hover:text-accent-dark"
            >
              {children}
              {icon}
            </a>
          ) : (
            children
          )}
        </dd>
      </div>
      {action}
    </div>
  );
}

function InfoCard({
  icon,
  tone,
  title,
  text,
}: {
  icon: ReactNode;
  tone: string;
  title: string;
  text: string;
}) {
  return (
    <section className={`${CARD} p-5 lg:p-7`}>
      <div className="flex items-center gap-3">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] ${tone}`}
        >
          {icon}
        </span>
        <h2 className="text-[17px] font-bold text-ink lg:text-xl">{title}</h2>
      </div>
      <p className="mt-3.5 text-[15px] leading-[1.7] text-ink-2">{text}</p>
    </section>
  );
}

async function Introduction({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "About" });
  return (
    <>
      <FadeIn className={REVEAL}>
        <h2 className={HEADING}>{t("valuesTitle")}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:mt-4 lg:grid-cols-4 lg:gap-4">
          {VALUES.map((key, i) => (
            <div key={key} className={`${CARD} flex gap-3.5 p-5 lg:flex-col`}>
              <span className="text-[15px] font-extrabold leading-[1.45] text-accent lg:text-xl">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                <h3 className="text-[15px] font-bold leading-[1.45] text-ink lg:text-base">
                  {t(`values.${key}.title`)}
                </h3>
                <p className="mt-1.5 text-sm leading-[1.6] text-ink-2">
                  {t(`values.${key}.desc`)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </FadeIn>

      <FadeIn className={REVEAL}>
        <h2 className={HEADING}>{t("ecoTitle")}</h2>
        <p className="mt-2 max-w-[760px] text-[15px] leading-[1.65] text-ink-2">
          {t("ecoIntro")}
        </p>
        <div className="mt-4 grid gap-3 lg:mt-5 lg:grid-cols-3 lg:gap-4">
          {ECOSYSTEM.map(({ key, Icon, tone }) => (
            <div key={key} className={`${CARD} flex gap-3.5 p-5`}>
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] ${tone}`}
              >
                <Icon className="h-[22px] w-[22px]" strokeWidth={1.9} />
              </span>
              <div className="min-w-0">
                <h3 className="text-[15px] font-bold leading-[1.45] text-ink lg:text-base">
                  {t(`eco.${key}.title`)}
                </h3>
                <p className="mt-1.5 text-sm leading-[1.6] text-ink-2">
                  {t(`eco.${key}.desc`)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </FadeIn>

      <FadeIn className={REVEAL}>
        <dl className="relative grid grid-cols-2 gap-x-4 gap-y-6 overflow-hidden rounded-[16px] bg-[linear-gradient(120deg,#14337F,#1E63D0)] px-5 py-6 lg:grid-cols-4 lg:px-10 lg:py-9">
          <span className="absolute -right-8 -top-9 h-[120px] w-[120px] rounded-full bg-white/[.07] lg:h-[200px] lg:w-[200px]" />
          {STATS.map((key) => (
            <div key={key} className="relative flex min-w-0 flex-col-reverse">
              <dt className="text-[13px] leading-[1.5] text-white/85 lg:text-[15px]">
                {t(`stats.${key}.label`)}
              </dt>
              <dd className="text-[25px] font-extrabold leading-[1.3] text-white lg:text-[38px]">
                {t(`stats.${key}.value`)}
              </dd>
            </div>
          ))}
        </dl>
      </FadeIn>

      <FadeIn className={REVEAL}>
        <h2 className={HEADING}>{t("historyTitle")}</h2>
        <ol className="mt-4 lg:mt-6 lg:grid lg:grid-cols-4 lg:gap-6">
          {HISTORY.map((key) => (
            <li
              key={key}
              className="group relative pb-6 pl-8 last:pb-0 lg:pb-0 lg:pl-0 lg:pt-8"
            >
              <span className="absolute bottom-0 left-[6px] top-4 w-0.5 bg-[#DCE3F0] group-last:hidden lg:-right-6 lg:bottom-auto lg:left-4 lg:top-[6px] lg:h-0.5 lg:w-auto" />
              <span className="absolute left-0 top-1.5 h-3.5 w-3.5 rounded-full border-[3px] border-[#D5E3FA] bg-accent lg:top-0" />
              <span className="inline-block rounded-full bg-[#EAF2FE] px-2.5 py-1 text-xs font-bold text-accent">
                {t(`history.${key}.year`)}
              </span>
              <h3 className="mt-2 text-[15px] font-bold leading-[1.45] text-ink lg:text-base">
                {t(`history.${key}.title`)}
              </h3>
              <p className="mt-1.5 text-sm leading-[1.6] text-ink-2">
                {t(`history.${key}.desc`)}
              </p>
            </li>
          ))}
        </ol>
      </FadeIn>
    </>
  );
}
