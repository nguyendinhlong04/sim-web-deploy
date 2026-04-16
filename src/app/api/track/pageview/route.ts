import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { sessionId, urlPath, referrer } = body;

    if (!sessionId || !urlPath) {
      return NextResponse.json({ error: "missing fields" }, { status: 400 });
    }

    const session = await prisma.webSession.findUnique({
      where: { sessionId },
      select: { sessionId: true },
    });
    if (!session) {
      return NextResponse.json({ error: "session not found" }, { status: 404 });
    }

    const track = await prisma.pageTrack.create({
      data: {
        sessionId,
        urlPath,
        referrer: referrer ?? null,
      },
    });

    await prisma.webSession.update({
      where: { sessionId },
      data: { pageCount: { increment: 1 } },
    });

    return NextResponse.json({ trackId: track.id });
  } catch {
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
