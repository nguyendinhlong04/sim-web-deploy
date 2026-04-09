import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { enrichWithPricing } from "@/lib/pricing";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const group = searchParams.get("group") || undefined;
  const provider = searchParams.get("provider") || undefined;
  const dataCapacity = searchParams.get("dataCapacity") || undefined;
  const locale = searchParams.get("locale") || "vi";
  const limitParam = searchParams.get("limit");
  const take = limitParam ? Math.min(parseInt(limitParam, 10), 100) : undefined;

  const where: Record<string, unknown> = { status: "PUBLISHED" };
  if (group) where.group = group;
  if (provider) where.provider = provider;
  if (dataCapacity) where.dataCapacity = dataCapacity;

  const translationFilter = locale === "all" ? {} : { where: { locale } };

  const products = await prisma.simProduct.findMany({
    where,
    include: {
      translations: translationFilter,
      media: { orderBy: { sortOrder: "asc" } },
      infoSections: {
        include: { translations: locale === "all" ? {} : { where: { locale } } },
        orderBy: { sortOrder: "asc" },
      },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    ...(take ? { take } : {}),
  });

  const enriched = await enrichWithPricing(products);

  const headers = new Headers();
  headers.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");

  return NextResponse.json({ items: enriched }, { headers });
}
