import { NextResponse } from "next/server";
import { AreaCheckError } from "@/lib/area-check/errors";
import { AreaCheckErrorCode, AreaCheckState } from "@/lib/area-check/types";

const ERROR_STATUS: Partial<Record<AreaCheckErrorCode, number>> = {
  FEATURE_DISABLED: 503,
  VALIDATION_ERROR: 400,
  SESSION_NOT_FOUND: 404,
  SESSION_EXPIRED: 410,
  INVALID_STATE_TRANSITION: 409,
  CONCURRENT_STEP_RUNNING: 409,
  RATE_LIMITED: 429,
  // Recoverable upstream issues are returned as 200 with error payload
  // so client fetch does not surface as browser-level failed resource noise.
  NO_ADDRESS_FOUND: 200,
  UPSTREAM_TIMEOUT: 200,
  UPSTREAM_CHANGED: 200,
  UPSTREAM_ERROR: 200,
  INTERNAL_ERROR: 500,
};

export function errorResponse(error: unknown, state?: AreaCheckState) {
  if (error instanceof AreaCheckError) {
    return NextResponse.json(error.toResponse(state), {
      status: ERROR_STATUS[error.code] ?? 500,
    });
  }

  return NextResponse.json(
    {
      errorCode: "INTERNAL_ERROR",
      message: "Unexpected error",
      state,
      retryable: false,
    },
    { status: 500 },
  );
}

export function ensureFeatureEnabled() {
  const raw = process.env.AREA_CHECK_AUTOMATION_ENABLED;
  if (raw && raw.toLowerCase() === "false") {
    throw new AreaCheckError("FEATURE_DISABLED", "Area check automation is disabled");
  }
}
