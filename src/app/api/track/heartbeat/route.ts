import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type") ?? "";
    let body: Record<string, unknown>;

    if (contentType.includes("application/json")) {
      body = await request.json().catch(() => ({}));
    } else {
      const text = await request.text();
      body = JSON.parse(text);
    }

    const sessionId = body.sessionId as string | undefined;
    const trackId = body.trackId as string | undefined;
    const duration = Number(body.duration) || 0;

    if (!sessionId || !trackId || duration < 0) {
      return NextResponse.json({ status: "skipped" });
    }

    await prisma.$transaction([
      prisma.pageTrack.update({
        where: { id: trackId },
        data: { stayDuration: duration },
      }),
      prisma.webSession.update({
        where: { sessionId },
        data: {
          totalDuration: {
            increment: Math.max(0, duration - (Number(body.prevDuration) || 0)),
          },
        },
      }),
    ]);

    return NextResponse.json({ status: "ok" });
  } catch {
    return NextResponse.json({ status: "error" });
  }
}
