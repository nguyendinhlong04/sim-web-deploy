import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAreaCheckSession, serializeAreaCheckSession } from "@/lib/area-check/session-store";
import { encodeStateToken } from "@/lib/area-check/session-token";
import { AreaCheckError } from "@/lib/area-check/errors";
import { ensureFeatureEnabled, errorResponse } from "@/lib/area-check/response";
import { isRateLimited } from "@/lib/area-check/rate-limit";

const createSessionSchema = z.object({
  locale: z.string().min(2).max(10).default("ja"),
  service: z.enum(["softbank_hikari", "softbank_air"]),
  housingType: z.enum(["apartment", "house"]),
});

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  try {
    ensureFeatureEnabled();

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    if (isRateLimited(`create:${ip}`)) {
      throw new AreaCheckError("RATE_LIMITED", "Too many requests", { retryable: true });
    }

    const body = await req.json();
    const parsed = createSessionSchema.safeParse(body);
    if (!parsed.success) {
      throw new AreaCheckError("VALIDATION_ERROR", "Invalid session payload");
    }

    const session = createAreaCheckSession(parsed.data);
    console.info("[area-check.session] created", {
      sessionId: session.id,
      service: session.service,
      housingType: session.housingType,
      durationMs: Date.now() - startedAt,
    });
    return NextResponse.json({
      sessionId: session.id,
      state: session.state,
      expiresAt: new Date(session.expiresAt).toISOString(),
      nextAction: "ENTER_POSTAL_CODE",
      stateToken: encodeStateToken(serializeAreaCheckSession(session)),
    });
  } catch (error) {
    console.error("[area-check.session] failed", {
      durationMs: Date.now() - startedAt,
    });
    return errorResponse(error);
  }
}
