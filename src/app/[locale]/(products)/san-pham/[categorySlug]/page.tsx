import { prisma } from "@/lib/prisma";
import { getTranslations, setRequestLocale } from "next-intl/server";
import CategoryListingContent from "./CategoryListingContent";
import StructuredData from "@/components/seo/StructuredData";
import { absoluteUrl, localizedAlternates } from "@/lib/seo";

export const revalidate = 300;

// Empty list + dynamicParams (default true) = on-demand ISR: each category is
// generated on first request, then served from cache for `revalidate` seconds.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: { locale: string; categorySlug: string };
}) {
  const { locale, categorySlug } = params;
  const category = await prisma.productCategory.findFirst({
    where: { slug: categorySlug, status: "PUBLISHED" },
    include: { translations: { where: { locale } } },
  });

  const name = category?.translations[0]?.name || category?.name || categorySlug;
  const description = category?.translations[0]?.description ?? undefined;

  return {
    title: name,
    description,
    alternates: localizedAlternates(locale, `/san-pham/${categorySlug}`),
    openGraph: { title: name, description, type: "website" },
  };
}

export default async function CategoryListingPage({
  params,
}: {
  params: { locale: string; categorySlug: string };
}) {
  const { locale, categorySlug } = params;
  setRequestLocale(locale);

  const [category, itemsRaw, totalCount, brandsRaw] = await Promise.all([
    prisma.productCategory.findFirst({
      where: { slug: categorySlug, status: "PUBLISHED" },
      include: { translations: { where: { locale } } },
    }),
    prisma.product.findMany({
      where: { status: "PUBLISHED", category: { slug: categorySlug } },
      include: {
        category: { include: { translations: { where: { locale } } } },
        translations: { where: { locale } },
        media: { orderBy: { sortOrder: "asc" }, take: 1 },
        _count: { select: { variants: true } },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      take: 20,
    }),
    prisma.product.count({
      where: { status: "PUBLISHED", category: { slug: categorySlug } },
    }),
    prisma.product.findMany({
      where: {
        status: "PUBLISHED",
        category: { slug: categorySlug },
        brand: { not: null },
      },
      select: { brand: true },
      distinct: ["brand"],
      orderBy: { brand: "asc" },
    }),
  ]);

  const categoryName =
    category?.translations[0]?.name || category?.name || categorySlug;

  const products = itemsRaw.map((p) => {
    const t = p.translations[0];
    const catT = p.category.translations[0];
    const discount =
      p.salePrice && p.salePrice < p.originalPrice
        ? Math.round(((p.originalPrice - p.salePrice) / p.originalPrice) * 100)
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

  const t = await getTranslations({ locale, namespace: "Products" });

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: t("home"),
        item: absoluteUrl(`/${locale}`),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: t("title"),
        item: absoluteUrl(`/${locale}/san-pham`),
      },
      {
        "@type": "ListItem",
        position: 3,
        name: categoryName,
        item: absoluteUrl(`/${locale}/san-pham/${categorySlug}`),
      },
    ],
  };

  const itemListLd = products.length
    ? {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: categoryName,
        numberOfItems: totalCount,
        itemListElement: products.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: p.name,
          url: absoluteUrl(`/${locale}/san-pham/${categorySlug}/${p.slug}`),
        })),
      }
    : null;

  return (
    <>
      <StructuredData data={breadcrumbLd} />
      {itemListLd && <StructuredData data={itemListLd} />}
      <CategoryListingContent
        categorySlug={categorySlug}
        initialCategoryName={categoryName}
        initialProducts={products}
        initialBrands={brandsRaw.map((b) => b.brand).filter(Boolean) as string[]}
        initialTotal={totalCount}
        initialTotalPages={Math.ceil(totalCount / 20)}
      />
    </>
  );
}
