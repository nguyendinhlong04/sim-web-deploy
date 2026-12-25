"use client";

import { useTranslations } from "next-intl";
import { useAppStore } from "@/components/shop/StoreLinks";

/** One store on a phone, both on a computer. */
export default function FooterAppLinks() {
  const t = useTranslations("Shop");
  const { phoneUrl, stores } = useAppStore();
  const links = phoneUrl ? [{ name: t("getApp"), url: phoneUrl }] : stores;
  return (
    <span className="flex flex-wrap justify-end gap-x-4 gap-y-1 font-mono text-[11px] text-[#A6AEBB]">
      {links.map(({ name, url }) => (
        <a
          key={url}
          href={url}
          target="_blank"
          rel="noopener"
          className="transition-colors hover:text-ink"
        >
          {name}
        </a>
      ))}
    </span>
  );
}
