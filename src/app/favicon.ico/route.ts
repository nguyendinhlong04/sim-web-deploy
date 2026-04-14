import { NextResponse } from "next/server";
import { getSiteConfig } from "@/lib/site-config";

export const dynamic = "force-dynamic";

export async function GET() {
  const config = await getSiteConfig();

  if (!config.logoUrl) {
    return new NextResponse(null, { status: 404 });
  }

  const res = await fetch(config.logoUrl);
  if (!res.ok) {
    return new NextResponse(null, { status: 404 });
  }

  const body = await res.arrayBuffer();
  const contentType = res.headers.get("content-type") || "image/png";

  return new NextResponse(body, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
