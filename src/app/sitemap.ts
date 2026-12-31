import type { MetadataRoute } from "next";
import { locales, defaultLocale } from "@/i18n/routing";
import { absoluteUrl } from "@/lib/seo";
import {
  getCategories,
  getEvents,
  getJobs,
  getNews,
  getProducts,
} from "@/lib/simcard";

// Built on request: listing products must not make a deploy depend on the
// SimCard API. The API responses themselves are cached.
export const dynamic = "force-dynamic";

/** hreflang alternates for a locale-agnostic path, e.g. "/san-pham/abc". */
function languagesFor(path: string): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const l of locales) languages[l] = absoluteUrl(`/${l}${path}`);
  languages["x-default"] = absoluteUrl(`/${defaultLocale}${path}`);
  return languages;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, products, news, events, jobs] = await Promise.all([
    getCategories(defaultLocale),
    getProducts(defaultLocale),
    getNews(defaultLocale),
    getEvents(defaultLocale).catch(() => []),
    getJobs(defaultLocale).catch(() => []),
  ]);

  const paths = [
    "",
    "/san-pham",
    "/dien",
    "/gioi-thieu",
    "/tin-tuc",
    "/tuyen-dung",
    "/lien-he",
    ...categories.map((c) => `/san-pham/${c.key}`),
    ...products.map((p) => `/san-pham/${p.categoryKey}/${p.id}`),
    ...news.map((n) => `/tin-tuc/${n.slug}`),
    ...events.map((e) => `/su-kien/${e.id}`),
    ...jobs.map((j) => `/tuyen-dung/${j.id}`),
  ];

  return paths.flatMap((path) => {
    const languages = languagesFor(path);
    return locales.map((locale) => ({
      url: absoluteUrl(`/${locale}${path}`),
      alternates: { languages },
    }));
  });
}
