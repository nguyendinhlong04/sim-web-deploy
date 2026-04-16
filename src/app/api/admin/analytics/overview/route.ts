import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const days = Number(request.nextUrl.searchParams.get("days")) || 30;
  const utmSource = request.nextUrl.searchParams.get("utm_source");
  const since = new Date(Date.now() - days * 86400000);

  const where = {
    createdAt: { gte: since },
    ...(utmSource ? { utmSource } : {}),
  };

  const [totalSessions, totalPageviews, avgDuration, bounceSessions] =
    await Promise.all([
      prisma.webSession.count({ where }),
      prisma.pageTrack.count({
        where: { createdAt: { gte: since }, ...(utmSource ? { session: { utmSource } } : {}) },
      }),
      prisma.webSession.aggregate({
        where,
        _avg: { totalDuration: true },
      }),
      prisma.webSession.count({
        where: { ...where, pageCount: { lte: 1 } },
      }),
    ]);

  const bounceRate =
    totalSessions > 0
      ? Math.round((bounceSessions / totalSessions) * 100)
      : 0;

  return NextResponse.json({
    totalSessions,
    totalPageviews,
    avgDuration: Math.round(avgDuration._avg.totalDuration ?? 0),
    bounceRate,
  });
}
