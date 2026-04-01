import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const locale = searchParams.get("locale") || "vi";
  const slugsParam = searchParams.get("slugs") || "";
  const limitPerCat = Math.min(
    parseInt(searchParams.get("limit") || "4", 10),
    12
  );

  const slugs = slugsParam
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (slugs.length === 0) {
    return NextResponse.json({ groups: {} });
  }

  const products = await prisma.product.findMany({
    where: {
      status: "PUBLISHED",
      category: { slug: { in: slugs } },
    },
    include: {
      category: { include: { translations: { where: { locale } } } },
      translations: { where: { locale } },
      media: { orderBy: { sortOrder: "asc" }, take: 1 },
      _count: { select: { variants: true } },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  const groups: Record<string, unknown[]> = {};
  for (const p of products) {
    const catSlug = p.category.slug;
    if (!groups[catSlug]) groups[catSlug] = [];
    if (groups[catSlug].length >= limitPerCat) continue;

    const t = p.translations[0];
    const catT = p.category.translations[0];
    const discount =
      p.salePrice && p.salePrice < p.originalPrice
        ? Math.round(
            ((p.originalPrice - p.salePrice) / p.originalPrice) * 100
          )
        : null;

    groups[catSlug].push({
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
        slug: catSlug,
        name: catT?.name || p.category.name,
      },
      variantCount: p._count.variants,
    });
  }

  const headers = new Headers();
  headers.set(
    "Cache-Control",
    "public, s-maxage=30, stale-while-revalidate=120"
  );

  return NextResponse.json({ groups }, { headers });
}
