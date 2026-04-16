import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const body = await request.json();
  const { originalUrl, utmSource, utmMedium, utmCampaign, utmContent, utmTerm } =
    body;

  if (!originalUrl?.trim() || !utmSource?.trim()) {
    return NextResponse.json(
      { error: "originalUrl and utmSource are required" },
      { status: 400 }
    );
  }

  const url = new URL(originalUrl.trim());
  url.searchParams.set("utm_source", utmSource.trim());
  if (utmMedium?.trim()) url.searchParams.set("utm_medium", utmMedium.trim());
  if (utmCampaign?.trim())
    url.searchParams.set("utm_campaign", utmCampaign.trim());
  if (utmContent?.trim())
    url.searchParams.set("utm_content", utmContent.trim());
  if (utmTerm?.trim()) url.searchParams.set("utm_term", utmTerm.trim());

  const link = await prisma.campaignLink.create({
    data: {
      campaignId: params.id,
      originalUrl: originalUrl.trim(),
      utmSource: utmSource.trim(),
      utmMedium: utmMedium?.trim() || null,
      utmCampaign: utmCampaign?.trim() || null,
      utmContent: utmContent?.trim() || null,
      utmTerm: utmTerm?.trim() || null,
      fullUrl: url.toString(),
    },
  });

  return NextResponse.json(link, { status: 201 });
}
