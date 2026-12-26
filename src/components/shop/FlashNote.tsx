import { useLocale, useTranslations } from "next-intl";
import { shopDateTime, yen } from "@/lib/format";
import type { Flash } from "@/lib/simcard";

export default function FlashNote({
  flash,
  terms,
}: {
  flash: Flash;
  /** Only the gift and how long it lasts; the rest is shown elsewhere. */
  terms?: boolean;
}) {
  const t = useTranslations("Shop");
  const locale = useLocale();
  const { gift } = flash;
  const giftName =
    gift &&
    (gift.type === "cash" && gift.amount !== null
      ? yen(gift.amount)
      : gift.productName);

  return (
    <span className="mt-1.5 block text-xs leading-[1.45] text-[#697186]">
      {[
        giftName && t("flashGift", { gift: giftName }),
        flash.target === "billing" &&
          flash.billingMonths &&
          t("flashMonths", { months: flash.billingMonths }),
        !terms && t("flashEnds", { date: shopDateTime(flash.endsAt, locale) }),
        !terms &&
          flash.soldPercent !== null &&
          t("flashSold", { percent: flash.soldPercent }),
      ]
        .filter(Boolean)
        .join(" · ")}
    </span>
  );
}
