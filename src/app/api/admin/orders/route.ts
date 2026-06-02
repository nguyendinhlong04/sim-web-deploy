import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

async function isAdmin(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  return !!token;
}

export async function GET(req: NextRequest) {
  if (!(await isAdmin(req)))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || undefined;
  const search = searchParams.get("search") || undefined;
  // Pagination: orders accumulate without bound, so never return the whole
  // table. Defaults keep old callers (no page param) on the first page.
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get("pageSize") || "30", 10) || 30));

  const where: Prisma.OrderWhereInput = {};
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { orderNumber: { contains: search, mode: "insensitive" } },
      { customerName: { contains: search, mode: "insensitive" } },
      { customerPhone: { contains: search } },
      { customerEmail: { contains: search, mode: "insensitive" } },
    ];
  }

  const [orders, total, grouped] = await prisma.$transaction([
    prisma.order.findMany({
      where,
      include: { items: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.order.count({ where }),
    // Status counts over the whole filtered set so the header badges stay
    // accurate even though only one page of rows is returned.
    prisma.order.groupBy({
      by: ["status"],
      where,
      _count: true,
      orderBy: { status: "asc" },
    }),
  ]);

  const statusCounts: Record<string, number> = {};
  for (const g of grouped) {
    statusCounts[g.status] = typeof g._count === "number" ? g._count : 0;
  }

  const simItems = orders
    .flatMap((o) => o.items)
    .filter((i) => i.provider && (!i.dataCapacity || i.validityDays == null));
  if (simItems.length > 0) {
    const productIds = [...new Set(simItems.map((i) => i.productId))];
    const simProducts = await prisma.simProduct.findMany({
      where: { id: { in: productIds } },
      select: { id: true, dataCapacity: true, validityDays: true, group: true },
    });
    const simMap = new Map(simProducts.map((p) => [p.id, p]));
    for (const order of orders) {
      for (const item of order.items) {
        const sim = simMap.get(item.productId);
        if (!sim) continue;
        const rec = item as Record<string, unknown>;
        if (!item.dataCapacity) rec.dataCapacity = sim.dataCapacity;
        if (item.validityDays == null) rec.validityDays = sim.validityDays;
        if (!item.group) rec.group = sim.group;
      }
    }
  }

  return NextResponse.json({ items: orders, total, page, pageSize, statusCounts });
}

export async function PUT(req: NextRequest) {
  if (!(await isAdmin(req)))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { id, status, notes } = body as {
    id: string;
    status?: string;
    notes?: string;
  };

  if (!id)
    return NextResponse.json({ error: "Missing order id" }, { status: 400 });

  const data: Record<string, unknown> = {};
  if (status) data.status = status;
  if (notes !== undefined) data.notes = notes;

  const order = await prisma.order.update({
    where: { id },
    data,
    include: { items: true },
  });

  return NextResponse.json(order);
}
