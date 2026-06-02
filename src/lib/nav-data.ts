import { prisma } from "@/lib/prisma";

export type NavCategory = {
  slug: string;
  name: string;
  translations: { locale: string; name: string }[];
};

let cached: NavCategory[] | null = null;
let cachedAt = 0;
const CACHE_TTL_MS = 5 * 60_000; // 5 minutes

/**
 * Top-level published product categories used for site navigation, the footer
 * and SEO structured data. Cached in-memory (per server instance) so it does
 * not hit the DB on every page render. Returns all translations so callers can
 * resolve the name for any locale via {@link localizedName}.
 */
export async function getNavCategories(): Promise<NavCategory[]> {
  const now = Date.now();
  if (cached && now - cachedAt < CACHE_TTL_MS) return cached;

  try {
    const cats = await prisma.productCategory.findMany({
      where: { status: "PUBLISHED", parentId: null },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        slug: true,
        name: true,
        translations: { select: { locale: true, name: true } },
      },
    });
    cached = cats;
    cachedAt = now;
    return cats;
  } catch {
    return cached ?? [];
  }
}

/** Resolve a category's name for the given locale, falling back to the base name. */
export function localizedName(cat: NavCategory, locale: string): string {
  return cat.translations.find((t) => t.locale === locale)?.name ?? cat.name;
}
