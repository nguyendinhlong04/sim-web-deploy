"use client";

import { Gift, Hash, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useAppStore } from "./StoreLinks";
import { GET_APP_URL, type Company } from "@/lib/simcard";

const FEATURES = [
  { key: "luckyNumbers", Icon: Hash },
  { key: "rewards", Icon: Gift },
  { key: "affiliate", Icon: Users },
] as const;

// Until the page is loaded again: coming back to the home page stays calm.
let shone = false;

/** What only the app offers. Follows the feature switches in SimCard. */
export default function AppFeatures({
  enabled,
}: {
  enabled: Company["features"];
}) {
  const t = useTranslations("Shop");
  const { phoneUrl, stores } = useAppStore();
  const card = useRef<HTMLElement>(null);
  const [shining, setShining] = useState(false);

  useEffect(() => {
    if (!card.current || shone) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        shone = true;
        setShining(true);
        observer.disconnect();
      },
      { threshold: 0.6 },
    );
    observer.observe(card.current);
    return () => observer.disconnect();
  }, []);

  const features = FEATURES.filter(({ key }) => enabled[key]);
  const links =
    phoneUrl || stores.length === 0
      ? [{ name: t("getApp"), url: phoneUrl ?? GET_APP_URL }]
      : stores;
  if (features.length === 0) return null;

  return (
    <section
      ref={card}
      className={`${shining ? "shine" : ""} relative overflow-hidden rounded-[16px] bg-[linear-gradient(135deg,#0E2450_0%,#1E63D0_72%,#2BA8CF_100%)] p-5 sm:p-7 lg:p-8`}
    >
      <span className="absolute -right-7 -top-10 h-[142px] w-[142px] rounded-full bg-white/[.09] lg:h-[220px] lg:w-[220px]" />
      <span className="absolute -bottom-[52px] -left-6 h-[104px] w-[104px] rounded-full bg-white/[.06]" />
      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[.12em] text-white/85">
            {t("appOnly")}
          </div>
          <h2 className="mt-2 text-xl font-bold leading-tight tracking-[-.01em] text-white lg:text-[26px]">
            {t("appOnlyTitle")}
          </h2>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2.5">
          {links.map(({ name, url }) => (
            <a
              key={url}
              href={url}
              target="_blank"
              rel="noopener"
              className="rounded-full bg-white px-5 py-2.5 text-sm font-bold text-accent transition-opacity hover:opacity-90"
            >
              {name}
            </a>
          ))}
        </div>
      </div>
      <div className="relative mt-5 grid gap-3 md:grid-cols-3 lg:mt-7 lg:gap-4">
        {features.map(({ key, Icon }) => (
          <div
            key={key}
            className="flex min-w-0 gap-3.5 rounded-[13px] border border-white/15 bg-[#0E2450]/35 p-4"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-white/[.18] text-white">
              <Icon className="h-[21px] w-[21px]" strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <h3 className="text-[15px] font-bold text-white">{t(key)}</h3>
              <p className="mt-1 text-[13px] leading-[1.5] text-white/85">
                {t(`${key}Desc`)}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
