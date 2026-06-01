import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/visitor-tracking";
import { lookupGeo } from "@/lib/ip-geo";
import { emitNewConversation, emitConversationUpdated } from "@/lib/chat-emit";

// GET /api/chat/conversations - List conversations (admin)
export async function GET(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const locale = searchParams.get("locale");
  const search = searchParams.get("search");

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (locale) where.visitorLocale = locale;
  if (search) {
    where.OR = [
      { visitorName: { contains: search } },
      { visitorEmail: { contains: search } },
      { visitorId: { contains: search } },
    ];
  }

  const conversations = await prisma.chatConversation.findMany({
    where,
    include: {
      agent: { select: { id: true, name: true } },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
      _count: {
        select: {
          messages: {
            where: { isRead: false, senderType: "VISITOR" },
          },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json(conversations);
}

// POST /api/chat/conversations - Create or resume a visitor conversation.
// This is the HTTP transport that makes chat work without a persistent socket
// server (e.g. on Vercel). `checkOnly: true` is a read-only existence probe.
export async function POST(req: NextRequest) {
  const body = await req.json();
  const {
    visitorId,
    visitorLocale,
    visitorName,
    visitorEmail,
    checkOnly,
    visitorDevice,
    visitorBrowser,
    visitorOs,
    pageUrl,
  } = body;

  if (!visitorId) {
    return NextResponse.json({ error: "visitorId required" }, { status: 400 });
  }

  // Normalize the email so it's a reliable key regardless of casing/whitespace.
  const email: string | undefined =
    typeof visitorEmail === "string" && visitorEmail.trim()
      ? visitorEmail.trim().toLowerCase()
      : undefined;

  // Resume order: prefer the customer's email (stable across changing IP /
  // visitorId / device), then fall back to an in-progress chat for this browser.
  let existing = email
    ? await prisma.chatConversation.findFirst({
        where: { visitorEmail: email },
        include: { messages: { orderBy: { createdAt: "asc" } } },
        orderBy: { updatedAt: "desc" },
      })
    : null;

  if (!existing) {
    existing = await prisma.chatConversation.findFirst({
      where: { visitorId, status: { not: "CLOSED" } },
      include: { messages: { orderBy: { createdAt: "asc" } } },
      orderBy: { createdAt: "desc" },
    });
  }

  // Read-only probe (widget open): never create or mutate.
  if (checkOnly) {
    return NextResponse.json(existing ?? null);
  }

  if (existing) {
    // Re-bind to this browser, fill in any provided info, reopen if it was a
    // closed conversation matched by email so the customer continues the thread.
    const updateData: Record<string, string> = {};
    if (existing.visitorId !== visitorId) updateData.visitorId = visitorId;
    if (visitorName) updateData.visitorName = visitorName;
    if (email) updateData.visitorEmail = email;
    if (visitorDevice) updateData.visitorDevice = visitorDevice;
    if (visitorBrowser) updateData.visitorBrowser = visitorBrowser;
    if (visitorOs) updateData.visitorOs = visitorOs;
    if (pageUrl) updateData.pageUrl = pageUrl;
    if (existing.status === "CLOSED") updateData.status = "WAITING";

    if (Object.keys(updateData).length > 0) {
      await prisma.chatConversation.update({
        where: { id: existing.id },
        data: updateData,
      });
      emitConversationUpdated({ id: existing.id, status: updateData.status });
    }

    const refreshed = await prisma.chatConversation.findUnique({
      where: { id: existing.id },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });
    return NextResponse.json(refreshed ?? existing);
  }

  // No existing conversation → create a new one.
  let country: string | undefined = body.visitorCountry;
  let city: string | undefined = body.visitorCity;
  if (!country && !city) {
    const ip = getClientIp(req.headers);
    const geo = await lookupGeo(ip);
    country = geo.country;
    city = geo.city;
  }

  const conversation = await prisma.chatConversation.create({
    data: {
      visitorId,
      visitorLocale: visitorLocale || "vi",
      visitorName,
      visitorEmail: email,
      visitorCountry: country,
      visitorCity: city,
      visitorDevice,
      visitorBrowser,
      visitorOs,
      pageUrl,
    },
    include: { messages: true },
  });

  // Auto-greeting
  const greeting = await prisma.chatGreeting.findUnique({
    where: { locale: visitorLocale || "vi" },
  });
  if (greeting && greeting.isActive) {
    const greetingMsg = await prisma.chatMessage.create({
      data: {
        conversationId: conversation.id,
        senderType: "SYSTEM",
        messageType: "SYSTEM",
        content: greeting.greeting,
      },
    });
    conversation.messages.push(greetingMsg);
  }

  emitNewConversation(conversation);

  return NextResponse.json(conversation, { status: 201 });
}
