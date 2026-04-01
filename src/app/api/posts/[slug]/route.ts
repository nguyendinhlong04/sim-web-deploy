import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const { searchParams } = request.nextUrl;
  const locale = searchParams.get("locale") || "vi";

  const post = await prisma.post.findFirst({
    where: { slug: params.slug, status: "PUBLISHED" },
    include: {
      translations: { where: { locale } },
      author: { select: { name: true } },
    },
  });

  if (!post) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const headers = new Headers();
  headers.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");

  return NextResponse.json({ item: post }, { headers });
}
