import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

async function isAdmin(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  return !!token;
}

const createSchema = z.object({
  slug: z.string().min(1).max(200),
  name: z.string().min(1),
  imageUrl: z.string().nullable().optional(),
  parentId: z.string().nullable().optional(),
  sortOrder: z.number().int().default(0),
  status: z.string().default("PUBLISHED"),
  translations: z
    .array(
      z.object({
        locale: z.string().min(1),
        name: z.string().min(1),
        description: z.string().nullable().optional(),
      }),
    )
    .default([]),
});

export async function GET(request: NextRequest) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const categories = await prisma.productCategory.findMany({
    include: {
      translations: true,
      _count: { select: { products: true } },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ items: categories });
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

  const { translations, ...data } = parsed.data;

  const category = await prisma.productCategory.create({
    data: {
      ...data,
      translations: { create: translations },
    },
    include: {
      translations: true,
      _count: { select: { products: true } },
    },
  });

  return NextResponse.json(category, { status: 201 });
}
