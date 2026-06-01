import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { prismaErrorToResponse } from "@/lib/prisma-errors";

async function isAdmin(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  return !!token;
}

const updateSchema = z.object({
  slug: z.string().min(1, "Slug không được để trống").max(200, "Slug quá dài (tối đa 200 ký tự)").optional(),
  sku: z.string().max(100, "SKU quá dài (tối đa 100 ký tự)").nullable().optional(),
  name: z.string().min(1, "Tên sản phẩm không được để trống").optional(),
  brand: z.string().nullable().optional(),
  categoryId: z.string().min(1, "Vui lòng chọn danh mục").optional(),
  description: z.string().nullable().optional(),
  highlights: z.array(z.string()).optional(),
  condition: z.string().nullable().optional(),
  originalPrice: z.number().min(0, "Giá gốc không hợp lệ").optional(),
  salePrice: z.number().min(0, "Giá bán không hợp lệ").nullable().optional(),
  status: z.string().optional(),
  sortOrder: z.number().int().optional(),
  showOnHome: z.boolean().optional(),
  translations: z
    .array(
      z.object({
        locale: z.string().min(1),
        name: z.string().min(1),
        description: z.string().nullable().optional(),
        highlights: z.array(z.string()).default([]),
        specs: z
          .array(z.object({ key: z.string(), value: z.string() }))
          .optional()
          .default([]),
      }),
    )
    .optional(),
  media: z
    .array(
      z.object({
        url: z.string().min(1),
        type: z.string().default("IMAGE"),
        alt: z.string().nullable().optional(),
        sortOrder: z.number().int().default(0),
      }),
    )
    .optional(),
  specs: z
    .array(
      z.object({
        key: z.string().min(1),
        value: z.string().min(1),
        sortOrder: z.number().int().default(0),
      }),
    )
    .optional(),
  variants: z
    .array(
      z.object({
        name: z.string().min(1),
        sku: z.string().nullable().optional(),
        color: z.string().nullable().optional(),
        originalPrice: z.number().min(0),
        salePrice: z.number().min(0).nullable().optional(),
        stock: z.number().int().default(0),
        sortOrder: z.number().int().default(0),
      }),
    )
    .optional(),
});

type RouteCtx = { params: { id: string } };

const fullInclude = {
  category: true,
  translations: true,
  media: { orderBy: { sortOrder: "asc" as const } },
  specs: { orderBy: { sortOrder: "asc" as const } },
  variants: { orderBy: { sortOrder: "asc" as const } },
};

export async function GET(request: NextRequest, { params }: RouteCtx) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const product = await prisma.product.findUnique({
    where: { id: params.id },
    include: fullInclude,
  });

  if (!product) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(product);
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

  const { translations, media, specs, variants, ...data } = parsed.data;

  try {
  await prisma.product.update({
    where: { id: params.id },
    data,
  });

  if (translations) {
    await prisma.productTranslation.deleteMany({
      where: { productId: params.id },
    });
    await prisma.productTranslation.createMany({
      data: translations.map((t) => ({ ...t, productId: params.id })),
    });
  }

  if (media) {
    await prisma.productMedia.deleteMany({ where: { productId: params.id } });
    await prisma.productMedia.createMany({
      data: media.map((m) => ({ ...m, productId: params.id })),
    });
  }

  if (specs) {
    await prisma.productSpec.deleteMany({ where: { productId: params.id } });
    await prisma.productSpec.createMany({
      data: specs.map((s) => ({ ...s, productId: params.id })),
    });
  }

  if (variants) {
    await prisma.productVariant.deleteMany({
      where: { productId: params.id },
    });
    await prisma.productVariant.createMany({
      data: variants.map((v) => ({ ...v, productId: params.id })),
    });
  }

  const product = await prisma.product.findUnique({
    where: { id: params.id },
    include: fullInclude,
  });

  return NextResponse.json(product);
  } catch (e) {
    const handled = prismaErrorToResponse(e);
    if (handled) return handled;
    console.error("Failed to update product:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: RouteCtx) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await prisma.product.delete({ where: { id: params.id } });

  return NextResponse.json({ status: "deleted" });
}
