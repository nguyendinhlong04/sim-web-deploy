"use client";

import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import { Check, Zap } from "lucide-react";
import { REGIONS, REGION_NAMES } from "@/lib/electricity-pricing";
import JapanRegionMap from "@/components/electricity/JapanRegionMap";
import PricingTable from "@/components/electricity/PricingTable";
import SavingsCalculator from "@/components/electricity/SavingsCalculator";

export default function ElectricityDetailsPage() {
  const t = useTranslations("ElecPrice");
  const locale = useLocale();

  const [activeRegion, setActiveRegion] = useState("tokyo");
  const region = REGIONS.find((r) => r.regionKey === activeRegion) ?? REGIONS[2];

  return (
    <div className="flex flex-col">
      {/* ── Hero card ── */}
      <section className="relative overflow-hidden rounded-[30px] bg-[#0B0F1A] px-6 py-11 sm:px-12 sm:py-14">
        <div className="absolute -right-[60px] -top-[90px] h-[340px] w-[340px] rounded-full bg-[radial-gradient(circle,#6286ED_0%,transparent_68%)] opacity-[.36]" />
        <div className="absolute -bottom-[100px] -left-[50px] h-[280px] w-[280px] rounded-full bg-[radial-gradient(circle,#4F2FD0_0%,transparent_70%)] opacity-[.26]" />
        <div className="relative max-w-[640px]">
          <div className="inline-flex items-center gap-[7px] font-mono text-xs font-medium uppercase tracking-[.16em] text-[#87A3F1]">
            <Zap size={14} strokeWidth={1.8} />
            Tokusuru Denki
          </div>
          <h1 className="mt-4 text-balance text-[28px] font-semibold leading-[1.1] tracking-[-.03em] text-white sm:text-[40px]">
            {t("title")}
          </h1>
          <p className="mt-4 max-w-[540px] text-[15px] leading-[1.6] text-[#AEB6C6] sm:text-[17px]">
            {t("subtitle")}
          </p>
        </div>
      </section>

      {/* ── Region Selector + Map ── */}
      <section className="mt-14">
        <div className="font-mono text-xs uppercase tracking-[.16em] text-[#9AA3B2]">
          {t("selectRegion")}
        </div>

        <div className="mt-7 grid gap-8 md:grid-cols-2">
          {/* Tab buttons */}
          <div className="space-y-2">
            {REGIONS.map((r) => (
              <button
                key={r.regionKey}
                type="button"
                onClick={() => setActiveRegion(r.regionKey)}
                className={`flex w-full items-center justify-between rounded-[14px] border px-5 py-3.5 text-left transition-all ${
                  activeRegion === r.regionKey
                    ? "border-accent bg-accent/5"
                    : "border-[#ECEEF2] bg-white hover:border-accent/40"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
                      activeRegion === r.regionKey
                        ? "bg-accent text-white"
                        : "bg-line-soft text-ink-3"
                    }`}
                  >
                    {REGION_NAMES[r.regionKey]?.charAt(0)}
                  </span>
                  <div>
                    <div
                      className={`text-[15px] font-semibold ${
                        activeRegion === r.regionKey ? "text-accent" : "text-ink"
                      }`}
                    >
                      {REGION_NAMES[r.regionKey]}
                    </div>
                    <div className="font-mono text-[11px] text-ink-3">
                      {r.providerName}
                    </div>
                  </div>
                </div>
                {activeRegion === r.regionKey && (
                  <Check size={20} strokeWidth={2.2} className="text-accent" />
                )}
              </button>
            ))}
          </div>

          {/* Map */}
          <div className="flex flex-col items-center justify-center rounded-[22px] border border-[#ECEEF2] bg-white p-6">
            <h2 className="mb-4 font-mono text-[11px] uppercase tracking-[.12em] text-ink-3">
              {t("mapTitle")}
            </h2>
            <JapanRegionMap activeRegion={activeRegion} onSelect={setActiveRegion} />
            {/* Prefectures display */}
            <div className="mt-4 text-center">
              <p className="mb-2 font-mono text-[10.5px] uppercase tracking-[.08em] text-ink-3">
                {t("prefectures")}
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {region.prefectures.map((p) => (
                  <span
                    key={p}
                    className="rounded-badge bg-accent/10 px-2.5 py-0.5 text-xs font-medium text-accent"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Pricing Table ── */}
      <section className="mt-14">
        <PricingTable region={region} t={(key: string) => t(key)} />
      </section>

      {/* ── Savings Calculator ── */}
      <section className="mt-14">
        <SavingsCalculator region={region} t={(key: string) => t(key)} />
      </section>

      {/* ── CTA ── */}
      <section className="mt-14 text-center">
        <Link
          href={`/${locale}/dien`}
          className="inline-flex items-center gap-2 rounded-[13px] bg-accent px-[30px] py-[15px] text-[15.5px] font-semibold text-white transition hover:-translate-y-px hover:bg-accent-dark"
        >
          {t("ctaText")}
          <span aria-hidden className="text-[16px]">→</span>
        </Link>
      </section>
    </div>
  );
}
