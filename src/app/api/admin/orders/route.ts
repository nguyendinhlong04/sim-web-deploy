import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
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

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { orderNumber: { contains: search, mode: "insensitive" } },
      { customerName: { contains: search, mode: "insensitive" } },
      { customerPhone: { contains: search } },
      { customerEmail: { contains: search, mode: "insensitive" } },
    ];
  }

  const orders = await prisma.order.findMany({
    where,
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });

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

  return NextResponse.json({ items: orders });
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
