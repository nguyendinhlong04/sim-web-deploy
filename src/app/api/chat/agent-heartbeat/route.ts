import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/prisma";

// POST /api/chat/agent-heartbeat
// The admin chat page calls this periodically so visitors can see whether an
// agent is online — without needing a persistent socket connection.
export async function POST(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  const userId = (token?.id as string | undefined) ?? token?.sub;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await prisma.user.update({
    where: { id: userId },
    data: { lastSeenAt: new Date() },
  }).catch(() => {});

  return NextResponse.json({ ok: true });
}
