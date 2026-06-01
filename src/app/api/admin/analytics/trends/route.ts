import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const days = Number(request.nextUrl.searchParams.get("days")) || 30;
  const utmSource = request.nextUrl.searchParams.get("utm_source");
  // Start the window at midnight (UTC) of the oldest bucket day so every fetched
  // row lands in a bucket. Using `now - days*86400000` pulls in part of an extra
  // older calendar day whose key has no bucket, silently dropping that data.
  const since = new Date(Date.now() - (days - 1) * 86400000);
  since.setUTCHours(0, 0, 0, 0);

  const sessionWhere = {
    createdAt: { gte: since },
    ...(utmSource ? { utmSource } : {}),
  };
  const pageWhere = {
    createdAt: { gte: since },
    ...(utmSource ? { session: { utmSource } } : {}),
  };

  const [sessions, pages] = await Promise.all([
    prisma.webSession.findMany({
      where: sessionWhere,
      select: { createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.pageTrack.findMany({
      where: pageWhere,
      select: { createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const buckets: Record<string, { sessions: number; pageviews: number }> = {};

  for (let i = 0; i < days; i++) {
    const d = new Date(Date.now() - (days - 1 - i) * 86400000);
    const key = d.toISOString().slice(0, 10);
    buckets[key] = { sessions: 0, pageviews: 0 };
  }

  for (const s of sessions) {
    const key = s.createdAt.toISOString().slice(0, 10);
    if (buckets[key]) buckets[key].sessions++;
  }

  for (const p of pages) {
    const key = p.createdAt.toISOString().slice(0, 10);
    if (buckets[key]) buckets[key].pageviews++;
  }

  const trend = Object.entries(buckets).map(([date, data]) => ({
    date,
    sessions: data.sessions,
    pageviews: data.pageviews,
  }));

  return NextResponse.json(trend);
}
