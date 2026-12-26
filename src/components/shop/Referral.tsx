"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Check, Copy } from "lucide-react";
import { referralCode } from "@/lib/app-links";

const KEY = "referral";

/**
 * Code of the customer whose shared link brought the visitor here. Kept while
 * the tab is open, so it survives a look at other pages.
 */
export function useReferral(): string | null {
  const pathname = usePathname();
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    const fromLink = referralCode(
      new URLSearchParams(window.location.search).get("ref"),
    );
    try {
      if (fromLink) sessionStorage.setItem(KEY, fromLink);
      setCode(fromLink ?? referralCode(sessionStorage.getItem(KEY)));
    } catch {
      setCode(fromLink); // Storage is blocked in some in-app browsers.
    }
  }, [pathname]);

  return code;
}

/**
 * The app stores do not pass the code on to a newly installed app, so the
 * visitor has to see it here and type it when signing up.
 */
export default function ReferralNote() {
  const t = useTranslations("Shop");
  const code = useReferral();
  const [copied, setCopied] = useState(false);
  if (!code) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* The code is on screen and can be typed. */
    }
  };

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-[14px] border border-accent/[.14] bg-[#F5F7FE] px-4 py-3">
      <p className="min-w-0 flex-1 basis-[210px] text-[13.5px] leading-[1.5] text-ink-2">
        {t("referralNote")}
      </p>
      <button
        type="button"
        onClick={copy}
        aria-label={`${t("copyCode")} ${code}`}
        className="flex h-11 shrink-0 items-center gap-2 rounded-[11px] border border-accent/25 bg-white px-3.5 font-mono text-sm font-semibold text-accent-dark"
      >
        {code}
        {copied ? (
          <Check className="h-4 w-4 text-ok" strokeWidth={2.2} />
        ) : (
          <Copy className="h-4 w-4 text-accent" strokeWidth={1.8} />
        )}
      </button>
    </div>
  );
}
