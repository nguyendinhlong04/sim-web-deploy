import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type RouteCtx = { params: { slug: string } };

export async function GET(request: NextRequest, { params }: RouteCtx) {
  const { searchParams } = request.nextUrl;
  const locale = searchParams.get("locale") || "vi";

  const product = await prisma.product.findUnique({
    where: { slug: params.slug },
    include: {
      category: { include: { translations: true } },
      translations: true,
      media: { orderBy: { sortOrder: "asc" } },
      specs: { orderBy: { sortOrder: "asc" } },
      variants: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!product || product.status !== "PUBLISHED") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const t = product.translations.find((t) => t.locale === locale);
  const catT = product.category.translations.find((t) => t.locale === locale);
  const discount =
    product.salePrice && product.salePrice < product.originalPrice
      ? Math.round(
          ((product.originalPrice - product.salePrice) /
            product.originalPrice) *
            100,
        )
      : null;

  // Fetch related products from same category
  const related = await prisma.product.findMany({
    where: {
      status: "PUBLISHED",
      categoryId: product.categoryId,
      id: { not: product.id },
    },
    include: {
      translations: true,
      media: { orderBy: { sortOrder: "asc" }, take: 1 },
    },
    take: 8,
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({
    id: product.id,
    slug: product.slug,
    sku: product.sku,
    name: t?.name || product.name,
    brand: product.brand,
    condition: product.condition,
    description: t?.description || product.description,
    highlights: t?.highlights || product.highlights,
    originalPrice: product.originalPrice,
    salePrice: product.salePrice,
    discount,
    rating: product.rating,
    ratingCount: product.ratingCount,
    category: {
      slug: product.category.slug,
      name: catT?.name || product.category.name,
    },
    media: product.media.map((m) => ({
      url: m.url,
      type: m.type,
      alt: m.alt,
    })),
    specs: (() => {
      const tSpecs = t?.specs as { key: string; value: string }[] | null;
      if (tSpecs && Array.isArray(tSpecs) && tSpecs.length > 0) {
        return tSpecs;
      }
      return product.specs.map((s) => ({ key: s.key, value: s.value }));
    })(),
    variants: product.variants.map((v) => ({
      id: v.id,
      name: v.name,
      color: v.color,
      originalPrice: v.originalPrice,
      salePrice: v.salePrice,
      stock: v.stock,
    })),
    related: related.map((r) => {
      const rt = r.translations.find((t) => t.locale === locale);
      const rDiscount =
        r.salePrice && r.salePrice < r.originalPrice
          ? Math.round(
              ((r.originalPrice - r.salePrice) / r.originalPrice) * 100,
            )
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
  });
}
