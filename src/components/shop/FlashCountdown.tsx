"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

/** Time left until the first sale ends, counted on the visitor's screen. */
export default function FlashCountdown({ until }: { until: string }) {
  const t = useTranslations("Home");
  const router = useRouter();
  // Unknown until mounted: the page itself is cached.
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const end = Date.parse(until);
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds > 0) return;
      clearInterval(timer);
      router.refresh();
    };
    const timer = setInterval(tick, 1000);
    tick();
    return () => clearInterval(timer);
  }, [until, router]);

  if (!left) return null;
  const days = Math.floor(left / 86400);
  const parts = [(left % 86400) / 3600, (left % 3600) / 60, left % 60].map(
    (n) => String(Math.floor(n)).padStart(2, "0"),
  );

  return (
    <div className="shrink-0 text-center text-white">
      <div className="mb-1 text-[11px] font-semibold text-white/90 lg:text-[13px]">
        {t("flashEndsIn")}
        {days > 0 && ` ${t("flashDays", { days })}`}
      </div>
      <div className="flex items-center justify-center gap-1 text-[15px] font-bold tabular-nums lg:text-xl">
        {parts.map((part, i) => (
          <span key={i} className="flex items-center gap-1">
            {i > 0 && ":"}
            <span className="rounded-[7px] bg-black/[.28] px-[7px] py-1 lg:px-2.5 lg:py-1.5">
              {part}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
