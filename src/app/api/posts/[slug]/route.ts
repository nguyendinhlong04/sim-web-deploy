import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const { searchParams } = request.nextUrl;
  const locale = searchParams.get("locale") || "vi";

  // Try per-locale slug first, then fallback to post slug
  let post = await prisma.post.findFirst({
    where: {
      status: "PUBLISHED",
      translations: { some: { slug: params.slug, locale } },
    },
    include: {
      translations: { where: { locale } },
      author: { select: { name: true } },
      postProducts: {
        include: {
          product: {
            include: {
              media: { take: 1, orderBy: { sortOrder: "asc" } },
              translations: { where: { locale } },
            },
          },
        },
        orderBy: { sortOrder: "asc" },
      },
      _count: { select: { comments: { where: { status: "APPROVED" } } } },
    },
  });

  if (!post) {
    post = await prisma.post.findFirst({
      where: { slug: params.slug, status: "PUBLISHED" },
      include: {
        translations: { where: { locale } },
        author: { select: { name: true } },
        postProducts: {
          include: {
            product: {
              include: {
                media: { take: 1, orderBy: { sortOrder: "asc" } },
                translations: { where: { locale } },
              },
            },
          },
          orderBy: { sortOrder: "asc" },
        },
        _count: { select: { comments: { where: { status: "APPROVED" } } } },
      },
    });
  }

  if (!post) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (
    post.allowedLocales.length > 0 &&
    !post.allowedLocales.includes(locale)
  ) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const headers = new Headers();
  headers.set(
    "Cache-Control",
    "public, s-maxage=60, stale-while-revalidate=300"
  );

  return NextResponse.json({ item: post }, { headers });
}
