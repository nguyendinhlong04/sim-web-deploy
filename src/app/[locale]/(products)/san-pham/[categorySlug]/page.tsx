import { prisma } from "@/lib/prisma";
import CategoryListingContent from "./CategoryListingContent";

export const revalidate = 60;

export default async function CategoryListingPage({
  params,
}: {
  params: { locale: string; categorySlug: string };
}) {
  const { locale, categorySlug } = params;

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

  return (
    <CategoryListingContent
      categorySlug={categorySlug}
      initialCategoryName={categoryName}
      initialProducts={products}
      initialBrands={brandsRaw.map((b) => b.brand).filter(Boolean) as string[]}
      initialTotal={totalCount}
      initialTotalPages={Math.ceil(totalCount / 20)}
    />
  );
}
