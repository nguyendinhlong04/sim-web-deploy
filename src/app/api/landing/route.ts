import { NextRequest, NextResponse } from "next/server";
import { getLandingData } from "@/lib/landing-cache";

/**
 * GET /api/landing?locale=vi
 * Public endpoint — returns cached landing page data for the given locale.
 */
export async function GET(request: NextRequest) {
  const locale = request.nextUrl.searchParams.get("locale") ?? "vi";

  try {
    const data = await getLandingData(locale);
    const headers = new Headers();
    headers.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
    return NextResponse.json(data, { headers });
  } catch {
    return NextResponse.json({ error: "Failed to load landing data" }, { status: 500 });
  }
}
