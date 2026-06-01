import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { emitNewMessage } from "@/lib/chat-emit";

// GET /api/chat/conversations/[id]/messages?after=<ISO timestamp>
// `after` lets pollers fetch only messages newer than the last one they hold.
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const after = req.nextUrl.searchParams.get("after");
  const afterDate = after ? new Date(after) : null;

  const messages = await prisma.chatMessage.findMany({
    where: {
      conversationId: params.id,
      ...(afterDate && !Number.isNaN(afterDate.getTime())
        ? { createdAt: { gt: afterDate } }
        : {}),
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(messages);
}

// POST /api/chat/conversations/[id]/messages
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const body = await req.json();
  const { senderType, senderId, senderName, messageType, content, metadata } = body;

  if (!content || !senderType) {
    return NextResponse.json({ error: "content and senderType required" }, { status: 400 });
  }

  const message = await prisma.chatMessage.create({
    data: {
      conversationId: params.id,
      senderType,
      senderId,
      senderName,
      messageType: messageType || "TEXT",
      content,
      metadata,
    },
  });

  // Update conversation timestamp (and reopen if a closed chat gets a new message)
  await prisma.chatConversation.update({
    where: { id: params.id },
    data: { updatedAt: new Date() },
  });

  // Instant delivery when a co-located socket server exists (no-op on Vercel).
  emitNewMessage(message);

  return NextResponse.json(message, { status: 201 });
}

// PATCH /api/chat/conversations/[id]/messages  body: { readerType: "AGENT" | "VISITOR" }
// Marks the OTHER party's messages as read (clears unread badges over HTTP).
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { readerType } = await req.json().catch(() => ({}));
  const senderType = readerType === "AGENT" ? "VISITOR" : "AGENT";

  await prisma.chatMessage.updateMany({
    where: { conversationId: params.id, senderType, isRead: false },
    data: { isRead: true },
  });

  return NextResponse.json({ ok: true });
}
