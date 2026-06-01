import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const days = Number(request.nextUrl.searchParams.get("days")) || 30;
  const utmSource = request.nextUrl.searchParams.get("utm_source");
  const since = new Date(Date.now() - days * 86400000);

  const pages = await prisma.pageTrack.groupBy({
    by: ["urlPath"],
    where: {
      createdAt: { gte: since },
      ...(utmSource ? { session: { utmSource } } : {}),
    },
    _count: { id: true },
    _sum: { stayDuration: true },
    _avg: { stayDuration: true },
    orderBy: { _count: { id: "desc" } },
    take: 20,
  });

  return NextResponse.json(
    pages.map((p) => ({
      urlPath: p.urlPath,
      views: p._count.id,
      totalDuration: p._sum.stayDuration ?? 0,
      avgDuration: Math.round(p._avg.stayDuration ?? 0),
    }))
  );
}
