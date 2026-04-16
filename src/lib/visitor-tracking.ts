import { UAParser } from "ua-parser-js";
import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";

export function parseUserAgent(userAgent: string | null) {
  const result = UAParser(userAgent ?? "");
  const deviceType = result.device?.type ?? "desktop";

  return {
    deviceType,
    browser: result.browser?.name ?? undefined,
    os: result.os?.name ?? undefined,
  };
}

export function getClientIp(headers: Headers) {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim();
  }

  return headers.get("x-real-ip") ?? "0.0.0.0";
}

export function generateAnonymousId(ip: string, userAgent: string): string {
  const now = new Date();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const secret = process.env.TRACKING_SECRET || "default-tracking-secret";
  const raw = `${ip}|${userAgent}|${monthKey}|${secret}`;
  return createHash("sha256").update(raw).digest("hex").slice(0, 16);
}

const GEO_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export async function lookupGeoIP(
  ip: string
): Promise<{ country: string | null; city: string | null }> {
  if (!ip || ip === "0.0.0.0" || ip === "127.0.0.1" || ip.startsWith("192.168.")) {
    return { country: null, city: null };
  }

  try {
    const cached = await prisma.geoIPCache.findUnique({ where: { ip } });
    if (cached && Date.now() - cached.cachedAt.getTime() < GEO_CACHE_TTL_MS) {
      return { country: cached.country, city: cached.city };
    }

    const res = await fetch(
      `http://ip-api.com/json/${ip}?fields=status,country,city`,
      { signal: AbortSignal.timeout(3000) }
    );
    const data = await res.json();

    if (data.status === "success") {
      const geo = { country: data.country as string, city: data.city as string };
      await prisma.geoIPCache.upsert({
        where: { ip },
        update: { country: geo.country, city: geo.city, cachedAt: new Date() },
        create: { ip, country: geo.country, city: geo.city },
      });
      return geo;
    }
  } catch {
    // GeoIP lookup failed silently
  }

  return { country: null, city: null };
}
