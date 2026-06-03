import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { invalidateProxyCache } from "@/lib/area-check/proxy-pool";

async function isAdmin(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  return !!token;
}

const createSchema = z.object({
  label: z.string().min(1, "Tên không được để trống").max(100),
  protocol: z.enum(["http", "https"]).default("http"),
  host: z.string().min(1, "Host không được để trống").max(255),
  port: z.number().int().min(1).max(65535),
  username: z.string().max(255).nullable().optional(),
  password: z.string().max(255).nullable().optional(),
  enabled: z.boolean().default(true),
  priority: z.number().int().default(100),
});

export async function GET(request: NextRequest) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const items = await prisma.areaProxy.findMany({
    orderBy: [{ priority: "asc" }, { createdAt: "desc" }],
  });
  return NextResponse.json({ items });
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
  const proxy = await prisma.areaProxy.create({ data: parsed.data });
  invalidateProxyCache();
  return NextResponse.json(proxy, { status: 201 });
}
