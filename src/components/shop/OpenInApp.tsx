"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useAppStore } from "./StoreLinks";
import { useReferral } from "./Referral";
import { openAppUrl } from "@/lib/app-links";
import { track } from "@/lib/analytics";

type Props = {
  /** Screen of the customer app, see `appPath`. */
  path: string;
  className?: string;
};

/**
 * "Already have the app?" on phones. A page cannot tell whether the app is
 * installed, so this stays apart from the button that leads to the store.
 */
export default function OpenInApp({ path, className = "" }: Props) {
  const t = useTranslations("Shop");
  const { phoneUrl } = useAppStore();
  const ref = useReferral();
  const [href, setHref] = useState<string | null>(null);

  useEffect(() => {
    if (!phoneUrl) return;
    const { userAgent } = navigator;
    setHref(openAppUrl({ path, ref, userAgent, storeUrl: phoneUrl }));
  }, [path, phoneUrl, ref]);

  if (!href) return null;
  return (
    <a
      href={href}
      onClick={() => track("open_app_click", { path })}
      className={`flex min-h-11 items-center justify-center gap-1.5 text-center text-sm text-ink-2 ${className}`}
    >
      {t("haveApp")}
      <span className="font-semibold text-accent underline underline-offset-4">
        {t("openInApp")}
      </span>
    </a>
  );
}
