import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { APP_SCHEME } from "@/lib/app-links";
import { yen } from "@/lib/format";
import { localizedAlternates, ogImage, ogLocale } from "@/lib/seo";
import { getCompany, type ProductCardData } from "@/lib/simcard";

type Page = {
  locale: string;
  /** Route without the locale prefix. */
  path: string;
  /** Omitted on the home page, which is titled with the shop's name. */
  title?: string;
  description?: string;
  /** Text under the title when the page is shared, if not `description`. */
  shareDescription?: string;
  image?: string | { url: string; width: number; height: number };
  /** Kept out of search engines. */
  unlisted?: boolean;
  /** This page in the customer app. Safari on iPhone then offers to open it. */
  appPath?: string;
};

/** Search-result and share-card details of one page. */
export async function pageMetadata({
  locale,
  path,
  title,
  description,
  shareDescription = description,
  image = ogImage(),
  appPath,
  unlisted,
}: Page): Promise<Metadata> {
  const { name, storeUrls } = await getCompany();
  const appId = storeUrls.ios?.match(/\/id(\d+)/)?.[1];
  return {
    // An undefined title would drop the layout's default one, leaving no <title>.
    title: title ?? { absolute: name },
    description,
    alternates: localizedAlternates(locale, path),
    // Next.js replaces the layout's openGraph with this one, it does not merge.
    openGraph: {
      siteName: name,
      title: title ?? name,
      description: shareDescription,
      locale: ogLocale(locale),
      type: "website",
      images: [image],
    },
    twitter: { card: "summary_large_image" },
    robots: unlisted ? { index: false, follow: false } : undefined,
    itunes:
      appPath && appId
        ? { appId, appArgument: `${APP_SCHEME}${appPath}` }
        : undefined,
  };
}

/** Lowest monthly (or, for devices, one-time) price in a group. */
export function cheapest(products: ProductCardData[], unit: "month" | "once") {
  return products
    .filter((p) => p.priceUnit === unit)
    .reduce<ProductCardData | null>(
      (best, p) => (best && best.price <= p.price ? best : p),
      null,
    );
}

/** "SIM in Japan: 14 options from ¥980/month. …", or null without prices. */
export async function describeProducts(
  locale: string,
  name: string,
  products: ProductCardData[],
): Promise<string | null> {
  const [t, company] = await Promise.all([
    getTranslations({ locale, namespace: "Shop" }),
    getCompany(),
  ]);
  const monthly = cheapest(products, "month");
  const lowest = monthly ?? cheapest(products, "once");
  if (!lowest) return null;
  return t("metaCategory", {
    name,
    count: products.length,
    price: `${yen(lowest.price)}${monthly ? t("perMonth") : ""}`,
    shop: company.name,
  });
}
