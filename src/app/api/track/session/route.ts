import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getClientIp,
  parseUserAgent,
  generateAnonymousId,
  lookupGeoIP,
} from "@/lib/visitor-tracking";

function parseUtmParams(landingPage: string | undefined) {
  if (!landingPage) return null;
  try {
    const url = new URL(landingPage);
    const utmSource = url.searchParams.get("utm_source");
    if (!utmSource) return null;
    return {
      utmSource,
      utmMedium: url.searchParams.get("utm_medium"),
      utmCampaign: url.searchParams.get("utm_campaign"),
      utmContent: url.searchParams.get("utm_content"),
      utmTerm: url.searchParams.get("utm_term"),
    };
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { sessionId, landingPage, language, screenWidth, screenHeight } = body;

    if (!sessionId) {
      return NextResponse.json({ error: "missing sessionId" }, { status: 400 });
    }

    const existing = await prisma.webSession.findUnique({
      where: { sessionId },
      select: { sessionId: true, utmSource: true },
    });

    if (existing) {
      const utm = parseUtmParams(landingPage);
      if (utm && !existing.utmSource) {
        await prisma.webSession.update({
          where: { sessionId },
          data: {
            utmSource: utm.utmSource,
            utmMedium: utm.utmMedium,
            utmCampaign: utm.utmCampaign,
            utmContent: utm.utmContent,
            utmTerm: utm.utmTerm,
            landingPage,
          },
        });
        await prisma.campaignLink
          .updateMany({
            where: { utmSource: utm.utmSource },
            data: { clickCount: { increment: 1 } },
          })
          .catch(() => {});
      }
      return NextResponse.json({ status: "exists" });
    }

    const ip = getClientIp(request.headers);
    const ua = request.headers.get("user-agent") ?? "";
    const { deviceType, browser, os } = parseUserAgent(ua);
    const anonymousId = generateAnonymousId(ip, ua);
    const geo = await lookupGeoIP(ip);
    const utm = parseUtmParams(landingPage);

    await prisma.webSession.create({
      data: {
        sessionId,
        anonymousId,
        deviceType,
        browserFamily: browser,
        osSystem: os,
        country: geo.country,
        city: geo.city,
        language: language ?? null,
        screenWidth: screenWidth ? Math.round(screenWidth) : null,
        screenHeight: screenHeight ? Math.round(screenHeight) : null,
        utmSource: utm?.utmSource ?? null,
        utmMedium: utm?.utmMedium ?? null,
        utmCampaign: utm?.utmCampaign ?? null,
        utmContent: utm?.utmContent ?? null,
        utmTerm: utm?.utmTerm ?? null,
        referrer: request.headers.get("referer"),
        landingPage: landingPage ?? null,
      },
    });

    if (utm?.utmSource) {
      await prisma.campaignLink
        .updateMany({
          where: { utmSource: utm.utmSource },
          data: { clickCount: { increment: 1 } },
        })
        .catch(() => {});
    }

    return NextResponse.json({ status: "created" });
  } catch {
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
