import { prisma } from "@/lib/prisma";
import ProductDetailContent from "./ProductDetailContent";

export const revalidate = 60;

export default async function ProductDetailPage({
  params,
}: {
  params: { locale: string; categorySlug: string; productSlug: string };
}) {
  const { locale, categorySlug, productSlug } = params;

  const raw = await prisma.product.findUnique({
    where: { slug: productSlug },
    include: {
      category: { include: { translations: true } },
      translations: true,
      media: { orderBy: { sortOrder: "asc" } },
      specs: { orderBy: { sortOrder: "asc" } },
      variants: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!raw || raw.status !== "PUBLISHED") {
    return <ProductDetailContent product={null} categorySlug={categorySlug} />;
  }

  const t = raw.translations.find((tr) => tr.locale === locale);
  const catT = raw.category.translations.find((tr) => tr.locale === locale);
  const discount =
    raw.salePrice && raw.salePrice < raw.originalPrice
      ? Math.round(((raw.originalPrice - raw.salePrice) / raw.originalPrice) * 100)
      : null;

  const related = await prisma.product.findMany({
    where: {
      status: "PUBLISHED",
      categoryId: raw.categoryId,
      id: { not: raw.id },
    },
    include: {
      translations: true,
      media: { orderBy: { sortOrder: "asc" }, take: 1 },
    },
    take: 8,
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  const product = {
    id: raw.id,
    slug: raw.slug,
    sku: raw.sku,
    name: t?.name || raw.name,
    brand: raw.brand,
    condition: raw.condition,
    description: t?.description || raw.description,
    highlights: (t?.highlights || raw.highlights) as string[],
    originalPrice: raw.originalPrice,
    salePrice: raw.salePrice,
    discount,
    rating: raw.rating,
    ratingCount: raw.ratingCount,
    category: {
      slug: raw.category.slug,
      name: catT?.name || raw.category.name,
    },
    media: raw.media.map((m) => ({ url: m.url, type: m.type, alt: m.alt })),
    specs: (() => {
      const tSpecs = t?.specs as { key: string; value: string }[] | null;
      if (tSpecs && Array.isArray(tSpecs) && tSpecs.length > 0) return tSpecs;
      return raw.specs.map((s) => ({ key: s.key, value: s.value }));
    })(),
    variants: raw.variants.map((v) => ({
      id: v.id,
      name: v.name,
      color: v.color,
      originalPrice: v.originalPrice,
      salePrice: v.salePrice,
      stock: v.stock,
    })),
    related: related.map((r) => {
      const rt = r.translations.find((tr) => tr.locale === locale);
      const rDiscount =
        r.salePrice && r.salePrice < r.originalPrice
          ? Math.round(((r.originalPrice - r.salePrice) / r.originalPrice) * 100)
          : null;
      return {
        id: r.id,
        slug: r.slug,
        name: rt?.name || r.name,
        brand: r.brand,
        condition: r.condition,
        originalPrice: r.originalPrice,
        salePrice: r.salePrice,
        discount: rDiscount,
        rating: r.rating,
        ratingCount: r.ratingCount,
        imageUrl: r.media[0]?.url || null,
      };
    }),
  };

  return <ProductDetailContent product={product} categorySlug={categorySlug} />;
}
