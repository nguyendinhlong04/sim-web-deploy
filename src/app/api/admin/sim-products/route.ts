import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { prismaErrorToResponse } from "@/lib/prisma-errors";
import { enrichWithPricing } from "@/lib/pricing";

async function isAdmin(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  return !!token;
}

const createSchema = z.object({
  slug: z.string().min(1, "Slug không được để trống").max(200, "Slug quá dài (tối đa 200 ký tự)"),
  sku: z.string().max(100, "SKU quá dài (tối đa 100 ký tự)").default(""),
  group: z.string().min(1, "Vui lòng chọn nhóm"),
  provider: z.string().min(1, "Vui lòng chọn nhà mạng"),
  price: z.number().min(0, "Giá không hợp lệ").default(0),
  promoPrice: z.number().min(0, "Giá khuyến mãi không hợp lệ").nullable().optional(),
  promoStart: z.string().nullable().optional(),
  promoEnd: z.string().nullable().optional(),
  dataCapacity: z.string().max(100).default(""),
  validityDays: z.number().int().min(1, "Thời hạn phải lớn hơn 0").default(30),
  status: z.string().default("DRAFT"),
  sortOrder: z.number().int().default(0),
  showOnHome: z.boolean().optional(),
  translations: z.array(
    z.object({
      locale: z.string().min(1),
      name: z.string().min(1),
      subtitle: z.string().default(""),
      description: z.string().default(""),
      metaTitle: z.string().nullable().optional(),
      metaDesc: z.string().nullable().optional(),
    })
  ).min(1, "Cần nhập tên sản phẩm cho ít nhất một ngôn ngữ"),
  media: z.array(
    z.object({
      type: z.string(),
      url: z.string().min(1),
      sortOrder: z.number().int().default(0),
    })
  ).default([]),
  infoSections: z.array(
    z.object({
      sortOrder: z.number().int().default(0),
      translations: z.array(
        z.object({
          locale: z.string().min(1),
          title: z.string().min(1),
          description: z.string().default(""),
        })
      ),
    })
  ).default([]),
  outrightSkus: z.array(
    z.object({
      sku: z.string().min(1),
      duration: z.number().int().min(1),
      durationUnit: z.enum(["DAY", "MONTH", "YEAR"]),
      sortOrder: z.number().int().default(0),
    })
  ).default([]),
});

export async function GET(request: NextRequest) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const group = searchParams.get("group") || undefined;
  const provider = searchParams.get("provider") || undefined;
  const status = searchParams.get("status") || undefined;

  const where: Record<string, string> = {};
  if (group) where.group = group;
  if (provider) where.provider = provider;
  if (status) where.status = status;

  const products = await prisma.simProduct.findMany({
    where,
    include: {
      translations: true,
      media: { orderBy: { sortOrder: "asc" } },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  // Real prices live in SQL Server (pricing_structures/promotions), not in the
  // Prisma `price` column. Additive only — keeps the existing response shape.
  const enriched = await enrichWithPricing(products);

  return NextResponse.json({ items: enriched });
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
      { status: 400 }
    );
  }

  const { translations, media, infoSections, outrightSkus, promoStart, promoEnd, ...data } = parsed.data;

  try {
    const product = await prisma.simProduct.create({
      data: {
        ...data,
        promoStart: promoStart ? new Date(promoStart) : null,
        promoEnd: promoEnd ? new Date(promoEnd) : null,
        translations: { create: translations },
        media: { create: media },
        infoSections: {
          create: infoSections.map((s) => ({
            sortOrder: s.sortOrder,
            translations: { create: s.translations },
          })),
        },
        outrightSkus: { create: outrightSkus },
      },
      include: {
        translations: true,
        media: { orderBy: { sortOrder: "asc" } },
        infoSections: { include: { translations: true }, orderBy: { sortOrder: "asc" } },
        outrightSkus: { orderBy: { sortOrder: "asc" } },
      },
    });

    return NextResponse.json(product, { status: 201 });
  } catch (e) {
    const handled = prismaErrorToResponse(e);
    if (handled) return handled;
    console.error("Failed to create SIM product:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
