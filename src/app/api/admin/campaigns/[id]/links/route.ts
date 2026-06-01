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

  // Accept URLs without a scheme (e.g. "example.com/page") by defaulting to
  // https, and return a clear 400 instead of an unhandled 500 if it's invalid.
  const rawUrl = originalUrl.trim();
  const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
  let url: URL;
  try {
    url = new URL(normalizedUrl);
  } catch {
    return NextResponse.json(
      { error: "originalUrl is not a valid URL" },
      { status: 400 }
    );
  }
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
      originalUrl: normalizedUrl,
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
