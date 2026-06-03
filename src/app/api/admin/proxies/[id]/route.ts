import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { invalidateProxyCache } from "@/lib/area-check/proxy-pool";

async function isAdmin(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  return !!token;
}

const updateSchema = z.object({
  label: z.string().min(1).max(100).optional(),
  protocol: z.enum(["http", "https"]).optional(),
  host: z.string().min(1).max(255).optional(),
  port: z.number().int().min(1).max(65535).optional(),
  username: z.string().max(255).nullable().optional(),
  password: z.string().max(255).nullable().optional(),
  enabled: z.boolean().optional(),
  priority: z.number().int().optional(),
});

type RouteCtx = { params: { id: string } };

export async function GET(request: NextRequest, { params }: RouteCtx) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const proxy = await prisma.areaProxy.findUnique({ where: { id: params.id } });
  if (!proxy) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(proxy);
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
  // Resetting failCount when an admin re-enables/edits a proxy gives it a fresh
  // chance in the rotation.
  const data: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.enabled === true) data.failCount = 0;
  const proxy = await prisma.areaProxy.update({ where: { id: params.id }, data });
  invalidateProxyCache();
  return NextResponse.json(proxy);
}

export async function DELETE(request: NextRequest, { params }: RouteCtx) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await prisma.areaProxy.delete({ where: { id: params.id } });
  invalidateProxyCache();
  return NextResponse.json({ status: "deleted" });
}
