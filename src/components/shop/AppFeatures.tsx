"use client";

import { Gift, Hash, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { useAppStore } from "./StoreLinks";
import { GET_APP_URL, type Company } from "@/lib/simcard";

const FEATURES = [
  { key: "luckyNumbers", Icon: Hash },
  { key: "rewards", Icon: Gift },
  { key: "affiliate", Icon: Users },
] as const;

/** What only the app offers. Follows the feature switches in SimCard. */
export default function AppFeatures({
  enabled,
}: {
  enabled: Company["features"];
}) {
  const t = useTranslations("Shop");
  const { phoneUrl, stores } = useAppStore();
  const features = FEATURES.filter(({ key }) => enabled[key]);
  const links =
    phoneUrl || stores.length === 0
      ? [{ name: t("getApp"), url: phoneUrl ?? GET_APP_URL }]
      : stores;
  if (features.length === 0) return null;

  return (
    <section className="rounded-[28px] border border-line-soft bg-white p-6 sm:p-10 lg:p-14">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="font-mono text-xs font-medium uppercase tracking-[.16em] text-[#9AA3B2]">
            {t("appOnly")}
          </div>
          <h2 className="mt-3 text-[26px] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[34px]">
            {t("appOnlyTitle")}
          </h2>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3">
          {links.map(({ name, url }) => (
            <a
              key={url}
              href={url}
              target="_blank"
              rel="noopener"
              className="rounded-[13px] bg-accent px-6 py-3.5 text-[15px] font-semibold text-white transition-all duration-200 hover:-translate-y-px hover:bg-accent-dark"
            >
              {name}
            </a>
          ))}
        </div>
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-3 lg:mt-10 lg:gap-5">
        {features.map(({ key, Icon }) => (
          <div
            key={key}
            className="min-w-0 rounded-card border border-[#ECEEF2] bg-page p-6"
          >
            <div className="flex h-[50px] w-[50px] items-center justify-center rounded-[14px] bg-accent/[0.08] text-accent">
              <Icon className="h-6 w-6" strokeWidth={1.7} />
            </div>
            <h3 className="mt-5 text-[17px] font-semibold text-ink sm:text-[19px]">
              {t(key)}
            </h3>
            <p className="mt-2 text-sm leading-[1.55] text-[#697186]">
              {t(`${key}Desc`)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
