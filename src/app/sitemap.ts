import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { locales, defaultLocale } from "@/i18n/routing";
import { absoluteUrl } from "@/lib/seo";

// Re-generate at most once an hour so new products/categories show up without
// hitting the DB on every crawl.
export const revalidate = 3600;

/** hreflang alternates for a locale-agnostic path, e.g. "/san-pham/abc". */
function languagesFor(path: string): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const l of locales) languages[l] = absoluteUrl(`/${l}${path}`);
  languages["x-default"] = absoluteUrl(`/${defaultLocale}${path}`);
  return languages;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = [
    "",
    "/san-pham",
    "/dien",
    "/sim-the",
    "/home-wifi",
    "/gioi-thieu",
    "/tin-tuc",
    "/lien-he",
  ];

  let categoryPaths: string[] = [];
  let productEntries: { path: string; updatedAt: Date }[] = [];

  try {
    const [categories, products] = await Promise.all([
      prisma.productCategory.findMany({
        where: { status: "PUBLISHED" },
        select: { slug: true },
      }),
      prisma.product.findMany({
        where: { status: "PUBLISHED" },
        select: {
          slug: true,
          updatedAt: true,
          category: { select: { slug: true } },
        },
      }),
    ]);
    categoryPaths = categories.map((c) => `/san-pham/${c.slug}`);
    productEntries = products.map((p) => ({
      path: `/san-pham/${p.category.slug}/${p.slug}`,
      updatedAt: p.updatedAt,
    }));
  } catch {
    // DB unavailable (e.g. at build time) — fall back to static routes only.
  }

  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  for (const path of [...staticRoutes, ...categoryPaths]) {
    const languages = languagesFor(path);
    for (const locale of locales) {
      entries.push({
        url: absoluteUrl(`/${locale}${path}`),
        lastModified: now,
        alternates: { languages },
      });
    }
  }

  for (const { path, updatedAt } of productEntries) {
    const languages = languagesFor(path);
    for (const locale of locales) {
      entries.push({
        url: absoluteUrl(`/${locale}${path}`),
        lastModified: updatedAt,
        alternates: { languages },
      });
    }
  }

  return entries;
}
