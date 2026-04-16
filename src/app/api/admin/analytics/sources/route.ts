import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const days = Number(request.nextUrl.searchParams.get("days")) || 30;
  const since = new Date(Date.now() - days * 86400000);

  const raw = await prisma.webSession.groupBy({
    by: ["utmSource"],
    where: { createdAt: { gte: since } },
    _count: { id: true },
    _avg: { totalDuration: true },
    orderBy: { _count: { id: "desc" } },
    take: 20,
  });

  const sources = raw.map((r) => ({
    source: r.utmSource || "(direct)",
    sessions: r._count.id,
    avgDuration: Math.round(r._avg.totalDuration ?? 0),
  }));

  return NextResponse.json(sources);
}
