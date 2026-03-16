import { NextRequest, NextResponse } from "next/server";
import { getAreaCheckSession, touchAreaCheckSession } from "@/lib/area-check/session-store";
import { AreaCheckError } from "@/lib/area-check/errors";
import { ensureFeatureEnabled, errorResponse } from "@/lib/area-check/response";

export async function GET(
  _req: NextRequest,
  context: { params: { id: string } },
) {
  try {
    ensureFeatureEnabled();

    const sessionId = context.params.id;
    const session = getAreaCheckSession(sessionId);
    if (!session) {
      throw new AreaCheckError("SESSION_NOT_FOUND", "Session not found");
    }

    touchAreaCheckSession(sessionId);

    return NextResponse.json({
      sessionId: session.id,
      state: session.state,
      locale: session.locale,
      service: session.service,
      housingType: session.housingType,
      postalCode: session.postalCode ?? null,
      addressCandidates: session.addressCandidates ?? [],
      result: session.result ?? null,
      expiresAt: new Date(session.expiresAt).toISOString(),
      updatedAt: new Date(session.updatedAt).toISOString(),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
