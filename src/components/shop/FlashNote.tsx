import { useLocale, useTranslations } from "next-intl";
import { Zap } from "lucide-react";
import { shopDateTime, yen } from "@/lib/format";
import type { Flash } from "@/lib/simcard";

export default function FlashNote({ flash }: { flash: Flash }) {
  const t = useTranslations("Shop");
  const locale = useLocale();
  const { gift } = flash;
  const giftName =
    gift && (gift.type === "cash" && gift.amount !== null ? yen(gift.amount) : gift.productName);

  return (
    <div className="flex items-start gap-1.5 text-[13px] leading-snug text-danger">
      <Zap size={14} className="mt-0.5 shrink-0" />
      <span>
        {[
          giftName && t("flashGift", { gift: giftName }),
          flash.target === "billing" &&
            flash.billingMonths &&
            t("flashMonths", { months: flash.billingMonths }),
          t("flashEnds", { date: shopDateTime(flash.endsAt, locale) }),
          flash.soldPercent !== null &&
            t("flashSold", { percent: flash.soldPercent }),
        ]
          .filter(Boolean)
          .join(" · ")}
      </span>
    </div>
  );
}
