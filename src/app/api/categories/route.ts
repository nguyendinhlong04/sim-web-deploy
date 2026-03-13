import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const locale = searchParams.get("locale") || "vi";

  const categories = await prisma.productCategory.findMany({
    where: { status: "PUBLISHED" },
    include: {
      translations: true,
      _count: { select: { products: { where: { status: "PUBLISHED" } } } },
      children: {
        where: { status: "PUBLISHED" },
        include: { translations: true },
        orderBy: { sortOrder: "asc" },
      },
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  const items = categories.map((cat) => {
    const t = cat.translations.find((t) => t.locale === locale);
    return {
      id: cat.id,
      slug: cat.slug,
      name: t?.name || cat.name,
      description: t?.description || null,
      imageUrl: cat.imageUrl,
      parentId: cat.parentId,
      productCount: cat._count.products,
      children: cat.children.map((child) => {
        const ct = child.translations.find((t) => t.locale === locale);
        return {
          id: child.id,
          slug: child.slug,
          name: ct?.name || child.name,
          imageUrl: child.imageUrl,
        };
      }),
    };
  });

  return NextResponse.json({ items });
}
