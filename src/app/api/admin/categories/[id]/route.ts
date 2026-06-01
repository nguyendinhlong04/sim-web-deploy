import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

async function isAdmin(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  return !!token;
}

const updateSchema = z.object({
  slug: z.string().min(1).max(200).optional(),
  name: z.string().min(1).optional(),
  imageUrl: z.string().nullable().optional(),
  parentId: z.string().nullable().optional(),
  sortOrder: z.number().int().optional(),
  status: z.string().optional(),
  translations: z
    .array(
      z.object({
        locale: z.string().min(1),
        name: z.string().min(1),
        description: z.string().nullable().optional(),
      }),
    )
    .optional(),
});

type RouteCtx = { params: { id: string } };

export async function GET(request: NextRequest, { params }: RouteCtx) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const category = await prisma.productCategory.findUnique({
    where: { id: params.id },
    include: { translations: true, _count: { select: { products: true } } },
  });

  if (!category) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(category);
}

export async function PUT(request: NextRequest, { params }: RouteCtx) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = updateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { translations, ...data } = parsed.data;

  await prisma.productCategory.update({
    where: { id: params.id },
    data,
  });

  if (translations) {
    await prisma.productCategoryTranslation.deleteMany({
      where: { categoryId: params.id },
    });
    await prisma.productCategoryTranslation.createMany({
      data: translations.map((t) => ({ ...t, categoryId: params.id })),
    });
  }

  const category = await prisma.productCategory.findUnique({
    where: { id: params.id },
    include: { translations: true, _count: { select: { products: true } } },
  });

  return NextResponse.json(category);
}

export async function DELETE(request: NextRequest, { params }: RouteCtx) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Products require a category (FK is Restrict), so deleting a category that
  // still has products throws. Guard it and return a clear error instead of 500.
  const productCount = await prisma.product.count({
    where: { categoryId: params.id },
  });
  if (productCount > 0) {
    return NextResponse.json(
      { error: "CATEGORY_HAS_PRODUCTS", productCount },
      { status: 409 }
    );
  }

  await prisma.productCategory.delete({ where: { id: params.id } });

  return NextResponse.json({ status: "deleted" });
}
