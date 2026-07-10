"use client";

import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import Image from "next/image";
import { Zap } from "lucide-react";
import StructuredData from "@/components/seo/StructuredData";

function useElecPriceT() {
  return useTranslations("ElecPrice");
}

type LandingTranslation = {
  title: string;
  subtitle: string | null;
  description: string | null;
  buttonText: string | null;
  buttonUrl: string | null;
};

type LandingSectionData = {
  sectionKey: string;
  sectionType: string;
  sortOrder: number;
  imageUrl: string | null;
  extraData: Record<string, unknown> | null;
  translation: LandingTranslation | null;
};

export type DienLandingData = {
  hero: LandingSectionData | null;
  features: LandingSectionData[];
  plans: LandingSectionData[];
  stepsNew: LandingSectionData[];
  stepsSwitch: LandingSectionData[];
  faqs: LandingSectionData[];
};

export default function DienContent({ landing }: { landing: DienLandingData | null }) {
  const t = useTranslations("Pages");
  const tElec = useElecPriceT();
  const locale = useLocale();

  const hasFeatures = landing?.features && landing.features.length > 0;
  const hasPlans = landing?.plans && landing.plans.length > 0;
  const hasSteps =
    (landing?.stepsNew && landing.stepsNew.length > 0) ||
    (landing?.stepsSwitch && landing.stepsSwitch.length > 0);
  const hasFaqs = landing?.faqs && landing.faqs.length > 0;
  const hasContent = hasFeatures || hasPlans || hasSteps || hasFaqs;

  const heroTitle = landing?.hero?.translation?.title || t("electric");
  const heroSubtitle = landing?.hero?.translation?.subtitle || t("electricDesc");

  return (
    <div className="flex flex-col">
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: t("electric"),
          description: t("electricDesc"),
        }}
      />

      {/* ── Hero card ── */}
      <section className="relative overflow-hidden rounded-[30px] bg-[#0B0F1A] px-6 py-12 sm:px-12 sm:py-14 lg:px-16 lg:py-[72px]">
        <div className="absolute -right-[60px] -top-[90px] h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,#6286ED_0%,transparent_68%)] opacity-[.36]" />
        <div className="absolute -bottom-[100px] -left-[50px] h-[300px] w-[300px] rounded-full bg-[radial-gradient(circle,#4F2FD0_0%,transparent_70%)] opacity-[.26]" />
        <div className="relative max-w-[640px]">
          <div className="inline-flex items-center gap-[7px] font-mono text-xs font-medium uppercase tracking-[.16em] text-[#87A3F1]">
            <Zap size={14} strokeWidth={1.8} />
            Tokusuru Denki
          </div>
          <h1 className="mt-5 text-balance text-[32px] font-semibold leading-[1.06] tracking-[-.03em] text-white sm:text-[42px] lg:text-[52px]">
            {heroTitle}
          </h1>
          <p className="mt-5 max-w-[540px] text-[16px] leading-[1.6] text-[#AEB6C6] sm:text-[18px]">
            {heroSubtitle}
          </p>
          {hasContent && (
            <div className="mt-[30px] flex flex-wrap gap-[9px]">
              {hasFeatures && (
                <a
                  href="#features"
                  className="rounded-[11px] bg-white px-[18px] py-[11px] text-[13.5px] font-semibold text-[#0B0F1A] transition hover:-translate-y-px"
                >
                  {landing!.features[0]?.translation?.buttonText || t("dienFeatures")}
                </a>
              )}
              {hasSteps && (
                <a
                  href="#steps"
                  className="rounded-[11px] border border-white/[.16] bg-white/[.08] px-[18px] py-[11px] text-[13.5px] font-semibold text-white transition hover:bg-white/[.14]"
                >
                  {landing!.stepsNew[0]?.translation?.buttonText || t("dienHowToApply")}
                </a>
              )}
              {hasFaqs && (
                <a
                  href="#faq"
                  className="rounded-[11px] border border-white/[.16] bg-white/[.08] px-[18px] py-[11px] text-[13.5px] font-semibold text-white transition hover:bg-white/[.14]"
                >
                  {t("dienFaq")}
                </a>
              )}
              <Link
                href={`/${locale}/dien/details`}
                className="rounded-[11px] border border-white/[.16] bg-white/[.08] px-[18px] py-[11px] text-[13.5px] font-semibold text-white transition hover:bg-white/[.14]"
              >
                {tElec("detailsLink")} →
              </Link>
            </div>
          )}
        </div>
      </section>

      {!hasContent && (
        <div className="py-24 text-center">
          <Zap size={56} strokeWidth={1.2} className="mx-auto text-[#D5DAE2]" />
          <p className="mt-4 text-[16px] text-ink-3">{t("electricDesc")}</p>
        </div>
      )}

      {/* ── Features 01-04 ── */}
      {hasFeatures && (
        <section id="features" className="mt-16 scroll-mt-24 lg:mt-20">
          <div className="font-mono text-xs uppercase tracking-[.16em] text-[#9AA3B2]">
            {landing!.features[0]?.translation?.buttonText || t("dienFeatures")}
          </div>
          <div className="mt-7 grid gap-[22px] md:grid-cols-2">
            {landing!.features.map((feature, idx) => {
              const tinted = idx % 4 === 3;
              return (
                <div
                  key={feature.sectionKey}
                  className={`rounded-[22px] border p-6 sm:p-[30px] ${
                    tinted
                      ? "border-accent/20 bg-accent/5"
                      : "border-[#ECEEF2] bg-white"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-[30px] font-bold tracking-[-.03em] text-accent">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="rounded-[6px] bg-accent px-2 py-1 font-mono text-[9px] font-semibold uppercase tracking-[.14em] text-white">
                      {t("dienFeatureBadge")}
                    </span>
                  </div>
                  <h3 className="mt-4 text-[18px] font-semibold tracking-[-.01em] sm:text-[20px]">
                    {feature.translation?.title || ""}
                  </h3>
                  {feature.translation?.subtitle && (
                    <p className="mt-1.5 text-[15px] font-semibold text-accent">
                      {feature.translation.subtitle}
                    </p>
                  )}
                  <p className="mt-2 text-[14.5px] leading-[1.6] text-[#697186]">
                    {feature.translation?.description || ""}
                  </p>
                  {feature.imageUrl && (
                    <div className="mt-5 overflow-hidden rounded-[14px] bg-[#F7F9FC] p-4">
                      <Image
                        src={feature.imageUrl}
                        alt={feature.translation?.title || ""}
                        width={500}
                        height={300}
                        className="max-h-52 w-full object-contain"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ── How to apply ── */}
      {hasSteps && (
        <section id="steps" className="mt-16 scroll-mt-24 lg:mt-20">
          <div className="font-mono text-xs uppercase tracking-[.16em] text-[#9AA3B2]">
            {landing!.stepsNew[0]?.translation?.buttonText || t("dienHowToApply")}
          </div>
          <div className="mt-7 grid gap-8 lg:grid-cols-2">
            {landing!.stepsNew.length > 0 && (
              <div>
                <div className="mb-4 flex items-center gap-[9px]">
                  <span className="h-2 w-2 rounded-full bg-ok" />
                  <h3 className="text-[17px] font-semibold">
                    {landing!.stepsNew[0]?.translation?.buttonText || t("dienNewRegistration")}
                  </h3>
                </div>
                <div className="flex flex-col gap-[11px]">
                  {landing!.stepsNew.map((step, idx) => (
                    <div
                      key={step.sectionKey}
                      className="flex items-start gap-[13px] rounded-[14px] border border-ok/20 bg-ok/5 px-5 py-[18px]"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ok font-mono text-sm font-semibold text-white">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 pt-0.5">
                        <div className="text-[14.5px] font-medium text-[#3F4754]">
                          {step.translation?.title || ""}
                        </div>
                        {step.translation?.description && (
                          <p className="mt-1 text-[13px] leading-[1.55] text-ink-3">
                            {step.translation.description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {landing!.stepsSwitch.length > 0 && (
              <div>
                <div className="mb-4 flex items-center gap-[9px]">
                  <span className="h-2 w-2 rounded-full bg-accent" />
                  <h3 className="text-[17px] font-semibold">
                    {landing!.stepsSwitch[0]?.translation?.buttonText || t("dienSwitchProvider")}
                  </h3>
                </div>
                <div className="flex flex-col gap-[11px]">
                  {landing!.stepsSwitch.map((step, idx) => (
                    <div
                      key={step.sectionKey}
                      className="flex items-start gap-[13px] rounded-[14px] border border-accent/20 bg-accent/5 px-5 py-[18px]"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-sm font-semibold text-white">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 pt-0.5">
                        <div className="text-[14.5px] font-medium text-[#3F4754]">
                          {step.translation?.title || ""}
                        </div>
                        {step.translation?.description && (
                          <p className="mt-1 text-[13px] leading-[1.55] text-ink-3">
                            {step.translation.description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ── Plans ── */}
      {hasPlans && (
        <section id="plans" className="mt-16 scroll-mt-24 lg:mt-20">
          <div className="font-mono text-xs uppercase tracking-[.16em] text-[#9AA3B2]">
            {landing!.plans[0]?.translation?.buttonText || t("dienPlans")}
          </div>
          {landing!.plans.some((p) => p.extraData?.discount) && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {landing!.plans
                .filter((p) => p.extraData?.discount)
                .map((plan) => (
                  <span
                    key={plan.sectionKey}
                    className="rounded-badge bg-danger/10 px-3 py-1.5 font-mono text-[10.5px] font-semibold uppercase text-danger"
                  >
                    {plan.translation?.title}: {String(plan.extraData!.discount)}
                  </span>
                ))}
            </div>
          )}
          <div className="mt-7 space-y-[22px]">
            {landing!.plans.map((plan) => (
              <div
                key={plan.sectionKey}
                className="overflow-hidden rounded-[22px] border border-[#ECEEF2] bg-white"
              >
                <div className={`flex flex-col ${plan.imageUrl ? "md:flex-row" : ""}`}>
                  <div className={`p-6 sm:p-[30px] ${plan.imageUrl ? "md:w-1/2" : ""}`}>
                    <h3 className="text-[20px] font-semibold tracking-[-.01em] sm:text-[22px]">
                      {plan.translation?.title || ""}
                    </h3>
                    {plan.translation?.subtitle && (
                      <p className="mt-2 text-[15.5px] font-semibold text-accent">
                        {plan.translation.subtitle}
                      </p>
                    )}
                    {plan.extraData?.price ? (
                      <div className="mt-4 inline-block rounded-[12px] bg-accent/[.08] px-4 py-2">
                        <span className="font-mono text-[24px] font-semibold text-accent">
                          {String(plan.extraData.price)}
                        </span>
                      </div>
                    ) : null}
                    {plan.extraData?.discount ? (
                      <div className="mt-3">
                        <span className="rounded-badge bg-danger/10 px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase text-danger">
                          {String(plan.extraData.discount)}
                        </span>
                      </div>
                    ) : null}
                    <p className="mt-4 text-[14.5px] leading-[1.6] text-[#697186]">
                      {plan.translation?.description || ""}
                    </p>
                  </div>
                  {plan.imageUrl && (
                    <div className="relative flex items-center justify-center bg-[#F7F9FC] p-6 md:w-1/2">
                      <Image
                        src={plan.imageUrl}
                        alt={plan.translation?.title || ""}
                        width={500}
                        height={350}
                        className="max-h-72 w-full object-contain"
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Pricing band */}
          <div className="mt-6 flex flex-col items-start gap-5 rounded-[20px] border border-[#ECEEF2] bg-white p-6 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-7">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[.08em] text-[#9AA3B2]">
                {tElec("title")}
              </div>
              <p className="mt-2 text-[15px] leading-[1.5] text-[#3F4754]">
                {tElec("subtitle")}
              </p>
            </div>
            <Link
              href={`/${locale}/dien/details`}
              className="inline-flex shrink-0 items-center gap-[7px] rounded-[12px] bg-accent px-[22px] py-[13px] text-[14.5px] font-semibold text-white transition hover:bg-accent-dark"
            >
              {tElec("detailsLink")} →
            </Link>
          </div>
        </section>
      )}

      {/* ── FAQ ── */}
      {hasFaqs && (
        <section id="faq" className="mt-16 scroll-mt-24 lg:mt-20">
          <div className="font-mono text-xs uppercase tracking-[.16em] text-[#9AA3B2]">
            {t("dienFaq")}
          </div>
          <div className="mt-7 grid gap-[18px] md:grid-cols-2">
            {landing!.faqs.map((faq) => (
              <FaqItem
                key={faq.sectionKey}
                question={faq.translation?.title || ""}
                answer={faq.translation?.description || ""}
              />
            ))}
          </div>
        </section>
      )}

      {/* ── CTA band ── */}
      <section className="mt-16 lg:mt-20">
        <div className="relative overflow-hidden rounded-[26px] bg-accent p-10 text-center sm:p-14">
          <div className="absolute -right-[30px] -top-[50px] h-[220px] w-[220px] rounded-full bg-white/[.14]" />
          <div className="absolute -bottom-[70px] -left-[30px] h-[200px] w-[200px] rounded-full bg-black/10" />
          <div className="relative">
            <h2 className="text-[26px] font-semibold tracking-[-.025em] text-white sm:text-[32px]">
              {t("dienCtaTitle")}
            </h2>
            <p className="mx-auto mt-3 max-w-[440px] text-[16px] leading-[1.55] text-white/85">
              {t("dienCtaDesc")}
            </p>
            <Link
              href={`/${locale}/lien-he`}
              className="mt-[26px] inline-flex items-center gap-2 rounded-[13px] bg-white px-[30px] py-[15px] text-[15.5px] font-semibold text-accent transition hover:-translate-y-px"
            >
              {t("dienCtaBtn")}
              <span aria-hidden className="text-[16px]">→</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function FaqItem({ question, answer }: { question: string; answer: string }) {
  if (!question) return null;
  return (
    <div className="rounded-[18px] border border-[#ECEEF2] bg-white p-6">
      <div className="flex items-start gap-2.5">
        <span className="text-[16px] font-bold text-accent">Q</span>
        <span className="text-[16px] font-semibold leading-[1.4]">{question}</span>
      </div>
      <p className="ml-[26px] mt-2.5 text-sm leading-[1.6] text-[#697186]">{answer}</p>
    </div>
  );
}
