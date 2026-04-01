import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const locale = searchParams.get("locale") || "vi";
  const categorySlug = searchParams.get("categorySlug") || undefined;
  const brand = searchParams.get("brand") || undefined;
  const condition = searchParams.get("condition") || undefined;
  const minPrice = searchParams.get("minPrice");
  const maxPrice = searchParams.get("maxPrice");
  const sort = searchParams.get("sort") || "popular";
  const page = parseInt(searchParams.get("page") || "1");
  const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 50);
  const search = searchParams.get("search") || undefined;

  const where: Prisma.ProductWhereInput = { status: "PUBLISHED" };

  if (categorySlug) {
    where.category = { slug: categorySlug };
  }
  if (brand) {
    where.brand = { equals: brand, mode: "insensitive" };
  }
  if (condition) {
    where.condition = condition;
  }
  if (minPrice || maxPrice) {
    const priceFilter: Prisma.FloatNullableFilter = {};
    if (minPrice) priceFilter.gte = parseFloat(minPrice);
    if (maxPrice) priceFilter.lte = parseFloat(maxPrice);
    where.OR = [
      { salePrice: priceFilter },
      ...((!where.OR as boolean)
        ? [{ salePrice: null, originalPrice: priceFilter as Prisma.FloatFilter }]
        : []),
    ];
  }
  if (search) {
    where.AND = [
      {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { brand: { contains: search, mode: "insensitive" } },
        ],
      },
    ];
  }

  let orderBy: Prisma.ProductOrderByWithRelationInput[] = [];
  switch (sort) {
    case "priceAsc":
      orderBy = [{ salePrice: { sort: "asc", nulls: "last" } }];
      break;
    case "priceDesc":
      orderBy = [{ salePrice: { sort: "desc", nulls: "last" } }];
      break;
    case "newest":
      orderBy = [{ createdAt: "desc" }];
      break;
    default:
      orderBy = [{ sortOrder: "asc" }, { createdAt: "desc" }];
  }

  const includeBrands = searchParams.get("brands") !== "false";

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: { include: { translations: { where: { locale } } } },
        translations: { where: { locale } },
        media: { orderBy: { sortOrder: "asc" }, take: 1 },
        _count: { select: { variants: true } },
      },
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  const brands = includeBrands
    ? await prisma.product.findMany({
        where: {
          status: "PUBLISHED",
          ...(categorySlug ? { category: { slug: categorySlug } } : {}),
          brand: { not: null },
        },
        select: { brand: true },
        distinct: ["brand"],
        orderBy: { brand: "asc" },
      })
    : [];

  const products = items.map((p) => {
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
      variantCount: p._count.variants,
    };
  });

  const headers = new Headers();
  headers.set("Cache-Control", "public, s-maxage=30, stale-while-revalidate=120");

  return NextResponse.json({
    items: products,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    brands: brands.map((b) => b.brand).filter(Boolean),
  }, { headers });
}
