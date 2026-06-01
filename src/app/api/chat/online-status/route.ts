import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Must run on every request — otherwise Next.js statically prerenders this
// handler at build time (no request/params are read) and forever returns the
// build-time value ("offline"), regardless of agent heartbeats.
export const dynamic = "force-dynamic";

// GET /api/chat/online-status
// An agent is "online" if they sent a heartbeat recently (DB-based, works on
// serverless). Falls back to the in-process socket room when co-located.
const ONLINE_WINDOW_MS = 60_000;

type SocketRooms = {
  sockets: { adapter: { rooms: Map<string, Set<string>> } };
};

export async function GET() {
  // Prefer the live socket room when the socket server runs in this process.
  const io = (globalThis as { __socketio?: SocketRooms }).__socketio;
  if (io) {
    const agentRoom = io.sockets.adapter.rooms.get("agents");
    if (agentRoom && agentRoom.size > 0) {
      return NextResponse.json({ online: true });
    }
  }

  // DB heartbeat fallback (Vercel / no socket server).
  try {
    const since = new Date(Date.now() - ONLINE_WINDOW_MS);
    const recent = await prisma.user.count({
      where: { lastSeenAt: { gte: since } },
    });
    return NextResponse.json({ online: recent > 0 });
  } catch {
    return NextResponse.json({ online: false });
  }
}
