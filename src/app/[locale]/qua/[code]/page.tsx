import { cache } from "react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import OrderButtons from "@/components/shop/OrderButtons";
import { appPath } from "@/lib/app-links";
import { pageMetadata } from "@/lib/page-metadata";
import { getSpinGift, spinGiftImage } from "@/lib/simcard";

type Props = { params: Promise<{ locale: string; code: string }> };

const loadGift = cache(async (code: string) =>
  /^[A-Za-z0-9]{10}$/.test(code) ? getSpinGift(code) : null,
);

// Built and cached on first visit (see the layout).
export function generateStaticParams() {
  return [];
}

export async function generateMetadata(props: Props) {
  const { locale, code } = await props.params;
  const gift = await loadGift(code);
  if (!gift) return {};
  return pageMetadata({
    locale,
    path: `/qua/${code}`,
    title: gift.title,
    description: gift.description,
    image: { url: spinGiftImage(code), width: 1200, height: 630 },
    appPath: appPath.spin,
    unlisted: true,
  });
}

/** Gift won at the app's lucky spin, shared by the customer who won it. */
export default async function SpinGiftPage(props: Props) {
  const { locale, code } = await props.params;
  setRequestLocale(locale);
  const [t, gift] = await Promise.all([
    getTranslations({ locale, namespace: "Shop" }),
    loadGift(code),
  ]);
  if (!gift) notFound();

  return (
    <article className="mx-auto w-full max-w-[720px]">
      {/* Drawn by SimCard with the text of the title on it, so no alt text. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={spinGiftImage(code)}
        alt=""
        width={1200}
        height={630}
        className="h-auto w-full rounded-[24px] border border-[#E7EBF4]"
      />
      <h1
        lang={gift.lang}
        className="mt-6 text-balance text-[26px] font-semibold leading-[1.25] tracking-[-.02em] text-ink sm:text-[34px]"
      >
        {gift.title}
      </h1>
      <p
        lang={gift.lang}
        className="mb-6 mt-3 text-[15px] leading-relaxed text-ink-2 sm:text-base"
      >
        {gift.description}
      </p>
      <OrderButtons
        product={{ id: null, name: gift.title }}
        appPath={appPath.spin}
        orderLabel={t("getApp")}
      />
    </article>
  );
}
