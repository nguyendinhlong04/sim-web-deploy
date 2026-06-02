import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

async function getUser(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  return token;
}

const createSchema = z.object({
  slug: z.string().min(1).max(200),
  status: z.string().default("DRAFT"),
  publishedAt: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  tags: z.array(z.string()).optional().default([]),
  allowedLocales: z.array(z.string()).optional().default([]),
  translations: z
    .array(
      z.object({
        locale: z.string().min(1),
        title: z.string().min(1),
        slug: z.string().nullable().optional(),
        metaTitle: z.string().nullable().optional(),
        metaDesc: z.string().nullable().optional(),
        content: z.string().default(""),
        excerpt: z.string().nullable().optional(),
        featuredImg: z.string().nullable().optional(),
      })
    )
    .min(1),
  productIds: z.array(z.string()).optional().default([]),
});

export async function GET(request: NextRequest) {
  const token = await getUser(request);
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const status = searchParams.get("status") || undefined;
  const category = searchParams.get("category") || undefined;

  const where: Record<string, string> = {};
  if (status) where.status = status;
  if (category) where.category = category;

  const posts = await prisma.post.findMany({
    where,
    include: {
      // List view only needs title + featured image; skip the huge content Text.
      translations: { select: { locale: true, title: true, featuredImg: true } },
      author: { select: { id: true, name: true, email: true } },
      _count: { select: { comments: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ items: posts });
}

export async function POST(request: NextRequest) {
  const token = await getUser(request);
  if (!token) {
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

  const { translations, publishedAt, productIds, ...data } = parsed.data;

  const post = await prisma.post.create({
    data: {
      ...data,
      authorId: token.sub as string,
      publishedAt: publishedAt ? new Date(publishedAt) : null,
      translations: { create: translations },
      ...(productIds.length > 0
        ? {
            postProducts: {
              create: productIds.map((pid, i) => ({
                productId: pid,
                sortOrder: i,
              })),
            },
          }
        : {}),
    },
    include: {
      translations: true,
      author: { select: { id: true, name: true, email: true } },
      postProducts: { include: { product: { include: { media: { take: 1 } } } }, orderBy: { sortOrder: "asc" } },
    },
  });

  return NextResponse.json(post, { status: 201 });
}
