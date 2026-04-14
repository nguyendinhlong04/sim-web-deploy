import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const locale = searchParams.get("locale") || "vi";
  const category = searchParams.get("category") || undefined;
  const limitParam = searchParams.get("limit");
  const take = limitParam ? Math.min(parseInt(limitParam, 10), 100) : undefined;

  const where: Prisma.PostWhereInput = {
    status: "PUBLISHED",
    OR: [
      { allowedLocales: { isEmpty: true } },
      { allowedLocales: { has: locale } },
    ],
  };
  if (category) where.category = category;

  const posts = await prisma.post.findMany({
    where,
    include: {
      translations: { where: { locale } },
      author: { select: { name: true } },
      _count: { select: { comments: { where: { status: "APPROVED" } } } },
    },
    orderBy: { publishedAt: "desc" },
    ...(take ? { take } : {}),
  });

  const headers = new Headers();
  headers.set(
    "Cache-Control",
    "public, s-maxage=60, stale-while-revalidate=300"
  );

  return NextResponse.json({ items: posts }, { headers });
}
