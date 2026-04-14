import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const commentSchema = z.object({
  authorName: z.string().min(1).max(100),
  authorEmail: z.string().email().optional().or(z.literal("")),
  content: z.string().min(1).max(5000),
  parentId: z.string().optional(),
  locale: z.string().default("vi"),
});

export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const post = await prisma.post.findFirst({
    where: { slug: params.slug, status: "PUBLISHED" },
    select: { id: true },
  });

  if (!post) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const comments = await prisma.postComment.findMany({
    where: {
      postId: post.id,
      status: "APPROVED",
      parentId: null,
    },
    include: {
      replies: {
        where: { status: "APPROVED" },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ items: comments });
}

export async function POST(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const post = await prisma.post.findFirst({
    where: { slug: params.slug, status: "PUBLISHED" },
    select: { id: true },
  });

  if (!post) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = commentSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { parentId, authorEmail, ...data } = parsed.data;

  if (parentId) {
    const parent = await prisma.postComment.findFirst({
      where: { id: parentId, postId: post.id, parentId: null },
    });
    if (!parent) {
      return NextResponse.json(
        { error: "Parent comment not found" },
        { status: 400 }
      );
    }
  }

  const comment = await prisma.postComment.create({
    data: {
      ...data,
      authorEmail: authorEmail || null,
      postId: post.id,
      parentId: parentId || null,
    },
  });

  return NextResponse.json(comment, { status: 201 });
}
