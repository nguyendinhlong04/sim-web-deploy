import { NextRequest, NextResponse } from "next/server";
import { SIMCARD_HEADERS, SIMCARD_URL, withoutEsim } from "@/lib/simcard";

// Read-only lookups the browser needs. The SimCard API does not allow
// cross-origin calls from this site, so they go through here.
const ALLOWED: Record<string, string[]> = {
  "catalog/products": ["q", "sort", "size", "lang"],
  "denki/resolve": ["postalCode"],
  "denki/compare": ["regionKey", "amperage", "kwh", "bill", "moveType", "lang"],
  "hikari/coverage-check": ["productId", "postalCode", "lang"],
};

export async function GET(request: NextRequest, props: { params: Promise<{ path: string[] }> }) {
  const params = await props.params;
  const path = params.path.join("/");
  const allowed = Object.hasOwn(ALLOWED, path) ? ALLOWED[path] : null;
  if (!allowed) {
    return NextResponse.json({ code: "not_found" }, { status: 404 });
  }

  const query = new URLSearchParams();
  for (const key of allowed) {
    const value = request.nextUrl.searchParams.get(key);
    if (value) query.set(key, value);
  }

  try {
    const res = await fetch(`${SIMCARD_URL}/api/app/${path}?${query}`, {
      headers: SIMCARD_HEADERS,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    // 429 from the rate limiter has no body.
    const body = await res.json().catch(() => ({ code: "unavailable" }));
    if (path === "catalog/products" && Array.isArray(body.items)) {
      body.items = withoutEsim(body.items);
    }
    return NextResponse.json(body, {
      status: res.status,
      headers: res.ok
        ? { "Cache-Control": "public, s-maxage=300" }
        : { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ code: "unavailable" }, { status: 502 });
  }
}
