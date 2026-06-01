import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const days = Number(request.nextUrl.searchParams.get("days")) || 30;
  const utmSource = request.nextUrl.searchParams.get("utm_source");
  const since = new Date(Date.now() - days * 86400000);

  const raw = await prisma.webSession.groupBy({
    by: ["country", "city"],
    where: {
      createdAt: { gte: since },
      ...(utmSource ? { utmSource } : {}),
    },
    _count: { id: true },
    _avg: { totalDuration: true },
    orderBy: { _count: { id: "desc" } },
    take: 30,
  });

  return NextResponse.json(
    raw.map((r) => ({
      country: r.country || "Unknown",
      city: r.city || "Unknown",
      sessions: r._count.id,
      avgDuration: Math.round(r._avg.totalDuration ?? 0),
    }))
  );
}
