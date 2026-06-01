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

  const [deviceData, browserData, osData, languageData] = await Promise.all([
    prisma.webSession.groupBy({
      by: ["deviceType"],
      where,
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
    }),
    prisma.webSession.groupBy({
      by: ["browserFamily"],
      where,
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
      take: 10,
    }),
    prisma.webSession.groupBy({
      by: ["osSystem"],
      where,
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
      take: 10,
    }),
    prisma.webSession.groupBy({
      by: ["language"],
      where,
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
      take: 15,
    }),
  ]);

  return NextResponse.json({
    devices: deviceData.map((d) => ({
      name: d.deviceType || "unknown",
      count: d._count.id,
    })),
    browsers: browserData.map((b) => ({
      name: b.browserFamily || "unknown",
      count: b._count.id,
    })),
    os: osData.map((o) => ({
      name: o.osSystem || "unknown",
      count: o._count.id,
    })),
    languages: languageData.map((l) => ({
      name: l.language || "unknown",
      count: l._count.id,
    })),
  });
}
