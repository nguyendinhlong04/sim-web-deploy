import { setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { enrichWithPricing } from "@/lib/pricing";
import { fetchSoldCountMap, boostSoldCount } from "@/lib/sold-count";
import { getLandingData } from "@/lib/landing-cache";
import { getNavCategories, localizedName } from "@/lib/nav-data";
import { absoluteUrl, localizedAlternates } from "@/lib/seo";
import StructuredData from "@/components/seo/StructuredData";
import HomeContent from "./HomeContent";

export const revalidate = 300;

export function generateMetadata({ params }: { params: { locale: string } }) {
  return { alternates: localizedAlternates(params.locale, "") };
}

export default async function HomePage({
  params,
}: {
  params: { locale: string };
}) {
  const locale = params.locale;
  setRequestLocale(locale);

  const [
    enrichedSimProducts,
    landingData,
    rawCatalogProducts,
    rawPosts,
    navCategories,
  ] = await Promise.all([
      prisma.simProduct
        .findMany({
          where: { status: "PUBLISHED", showOnHome: true },
          include: {
            translations: { where: { locale } },
            media: { orderBy: { sortOrder: "asc" }, take: 1 },
          },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
          take: 10,
        })
        .then((products) => enrichWithPricing(products)),

      getLandingData(locale),

      prisma.product.findMany({
        where: { status: "PUBLISHED", showOnHome: true },
        include: {
          category: { include: { translations: { where: { locale } } } },
          translations: { where: { locale } },
          media: { orderBy: { sortOrder: "asc" }, take: 1 },
          _count: { select: { variants: true } },
        },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
        take: 4,
      }),

      prisma.post.findMany({
        where: { status: "PUBLISHED" },
        include: {
          translations: { where: { locale } },
          author: { select: { name: true } },
        },
        orderBy: { publishedAt: "desc" },
        take: 3,
      }),

      getNavCategories(),
    ]);

  const categoryItemList = navCategories.length
    ? {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Product categories",
        itemListElement: navCategories.map((cat, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: localizedName(cat, locale),
          url: absoluteUrl(`/${locale}/san-pham/${cat.slug}`),
        })),
      }
    : null;

  const soldMap = await fetchSoldCountMap(
    enrichedSimProducts.map((p) => p.sku).filter(Boolean)
  );
  const rawSimProducts = enrichedSimProducts.map((p) => ({
    ...p,
    soldCount: boostSoldCount(soldMap.get(p.sku) ?? 0),
  }));

  const simProducts = JSON.parse(JSON.stringify(rawSimProducts));

  const catalogProducts = rawCatalogProducts.map((p) => {
    const t = p.translations[0];
    const catT = p.category.translations[0];
    const discount =
      p.salePrice && p.salePrice < p.originalPrice
        ? Math.round(
            ((p.originalPrice - p.salePrice) / p.originalPrice) * 100
          )
        : null;
    return {
      id: p.id,
      slug: p.slug,
      name: t?.name || p.name,
      brand: p.brand,
      condition: p.condition,
      originalPrice: p.originalPrice,
      salePrice: p.salePrice,
      discount,
      rating: p.rating,
      ratingCount: p.ratingCount,
      imageUrl: p.media[0]?.url || null,
      category: {
        slug: p.category.slug,
        name: catT?.name || p.category.name,
      },
    };
  });

  const posts = rawPosts.map((p) => ({
    id: p.id,
    slug: p.slug,
    category: p.category,
    publishedAt: p.publishedAt?.toISOString() ?? null,
    author: p.author,
    translations: p.translations.map((t) => ({
      title: t.title,
      excerpt: t.excerpt,
      featuredImg: t.featuredImg,
    })),
  }));

  return (
    <>
      {categoryItemList && <StructuredData data={categoryItemList} />}
      <HomeContent
        simProducts={simProducts}
        landing={landingData}
        catalogProducts={catalogProducts}
        posts={posts}
      />
    </>
  );
}
