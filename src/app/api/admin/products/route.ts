import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { prismaErrorToResponse } from "@/lib/prisma-errors";

async function isAdmin(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  return !!token;
}

const createSchema = z.object({
  slug: z.string().min(1, "Slug không được để trống").max(200, "Slug quá dài (tối đa 200 ký tự)"),
  sku: z.string().max(100, "SKU quá dài (tối đa 100 ký tự)").nullable().optional(),
  name: z.string().min(1, "Tên sản phẩm không được để trống"),
  brand: z.string().nullable().optional(),
  categoryId: z.string().min(1, "Vui lòng chọn danh mục"),
  description: z.string().nullable().optional(),
  highlights: z.array(z.string()).default([]),
  condition: z.string().nullable().optional(),
  originalPrice: z.number().min(0, "Giá gốc không hợp lệ"),
  salePrice: z.number().min(0, "Giá bán không hợp lệ").nullable().optional(),
  status: z.string().default("DRAFT"),
  sortOrder: z.number().int().default(0),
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
    .default([]),
  media: z
    .array(
      z.object({
        url: z.string().min(1),
        type: z.string().default("IMAGE"),
        alt: z.string().nullable().optional(),
        sortOrder: z.number().int().default(0),
      }),
    )
    .default([]),
  specs: z
    .array(
      z.object({
        key: z.string().min(1),
        value: z.string().min(1),
        sortOrder: z.number().int().default(0),
      }),
    )
    .default([]),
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
    .default([]),
});

export async function GET(request: NextRequest) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const categoryId = searchParams.get("categoryId") || undefined;
  const status = searchParams.get("status") || undefined;
  const search = searchParams.get("search") || undefined;

  const where: Record<string, unknown> = {};
  if (categoryId) where.categoryId = categoryId;
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { sku: { contains: search, mode: "insensitive" } },
      { brand: { contains: search, mode: "insensitive" } },
    ];
  }

  const products = await prisma.product.findMany({
    where,
    include: {
      category: true,
      // List view only renders the name; skip the heavy description Text.
      translations: { select: { locale: true, name: true } },
      media: { orderBy: { sortOrder: "asc" }, take: 1 },
      _count: { select: { variants: true } },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ items: products });
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = createSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { translations, media, specs, variants, ...data } = parsed.data;

  try {
    const product = await prisma.product.create({
      data: {
        ...data,
        translations: { create: translations },
        media: { create: media },
        specs: { create: specs },
        variants: { create: variants },
      },
      include: {
        category: true,
        translations: true,
        media: { orderBy: { sortOrder: "asc" } },
        specs: { orderBy: { sortOrder: "asc" } },
        variants: { orderBy: { sortOrder: "asc" } },
      },
    });

    return NextResponse.json(product, { status: 201 });
  } catch (e) {
    const handled = prismaErrorToResponse(e);
    if (handled) return handled;
    console.error("Failed to create product:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
