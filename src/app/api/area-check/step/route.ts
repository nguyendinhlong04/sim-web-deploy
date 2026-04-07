import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { expectedStateForAction } from "@/lib/area-check/state-machine";
import {
  acquireSessionLock,
  aliasAreaCheckSession,
  createAreaCheckSession,
  getAreaCheckSession,
  patchAreaCheckSession,
  releaseSessionLock,
  transitionAreaCheckSession,
} from "@/lib/area-check/session-store";
import { normalizePostalCode } from "@/lib/area-check/normalizers";
import { resolveProvider } from "@/lib/area-check/postal-router";
import {
  resolveAddressResult,
  searchAddressCandidates,
  getUpstreamUrl,
} from "@/lib/area-check/proxy-runner";
import { AreaCheckError } from "@/lib/area-check/errors";
import { ensureFeatureEnabled, errorResponse } from "@/lib/area-check/response";
import { getCache, setCache } from "@/lib/area-check/cache";
import { isRateLimited } from "@/lib/area-check/rate-limit";
import {
  AreaCheckFallback,
  AreaCheckHousingType,
  AreaCheckService,
  AreaCheckSession,
} from "@/lib/area-check/types";

export const maxDuration = 60;
const HANDLER_TIMEOUT_MS = 50_000;

function remainingMs(startedAt: number) {
  return HANDLER_TIMEOUT_MS - (Date.now() - startedAt);
}

async function runWithSafeTimeout<T>(
  task: Promise<T>,
  timeoutMs: number,
  timeoutMessage: string,
): Promise<T> {
  if (timeoutMs <= 0) {
    throw new AreaCheckError("UPSTREAM_TIMEOUT", timeoutMessage, { retryable: true });
  }

  return await new Promise<T>((resolve, reject) => {
    let settled = false;
    const timeoutId = setTimeout(() => {
      if (settled) return;
      settled = true;
      task.catch(() => undefined);
      reject(new AreaCheckError("UPSTREAM_TIMEOUT", timeoutMessage, { retryable: true }));
    }, timeoutMs);

    task.then(
      (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        resolve(value);
      },
      (error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        reject(error);
      },
    );
  });
}

const serviceEnum = z.enum(["softbank_hikari", "softbank_air"]);
const housingEnum = z.enum(["apartment", "house"]);
const candidateArray = z.array(z.object({ id: z.string(), label: z.string() }));

const searchByPostalSchema = z.object({
  sessionId: z.string().min(1),
  action: z.literal("SEARCH_BY_POSTAL"),
  postalCode: z.string().min(3),
  service: serviceEnum.optional(),
  housingType: housingEnum.optional(),
});

const selectAddressSchema = z.object({
  sessionId: z.string().min(1),
  action: z.literal("SELECT_ADDRESS_CANDIDATE"),
  candidateId: z.string().min(1),
  service: serviceEnum.optional(),
  housingType: housingEnum.optional(),
  postalCode: z.string().optional(),
  candidatePath: z.string().optional(),
  addressCandidates: candidateArray.optional(),
});

const goBackSchema = z.object({
  sessionId: z.string().min(1),
  action: z.literal("GO_BACK"),
  candidatePath: z.string(),
  addressCandidates: candidateArray,
});

const stepSchema = z.union([searchByPostalSchema, selectAddressSchema, goBackSchema]);

function matchesExpectedState(
  current: AreaCheckSession["state"],
  expected: AreaCheckSession["state"] | AreaCheckSession["state"][],
): boolean {
  return Array.isArray(expected) ? expected.includes(current) : current === expected;
}

function buildFallback(
  message: string,
  prefill?: {
    service?: AreaCheckService;
    housingType?: AreaCheckHousingType;
    postalCode?: string;
  },
): AreaCheckFallback {
  const upstreamUrl = prefill?.postalCode
    ? getUpstreamUrl(prefill.postalCode)
    : "https://flets.com/app_new/cao/SelectAddress";
  return {
    type: "OPEN_UPSTREAM",
    message,
    upstreamUrl,
    prefill,
  };
}

function getOrCreateSession(
  sessionId: string,
  payload: {
    service?: AreaCheckService;
    housingType?: AreaCheckHousingType;
    postalCode?: string;
    addressCandidates?: { id: string; label: string }[];
  },
  requiredState: AreaCheckSession["state"],
): AreaCheckSession {
  const existing = getAreaCheckSession(sessionId);
  if (existing) return existing;

  const service = payload.service ?? "softbank_hikari";
  const housingType = payload.housingType ?? "apartment";

  const session = createAreaCheckSession({ locale: "ja", service, housingType });

  patchAreaCheckSession(session.id, {
    postalCode: payload.postalCode,
    addressCandidates: payload.addressCandidates,
    state: requiredState,
  });

  const patched = getAreaCheckSession(session.id);
  if (!patched) return session;

  // Also register under the external sessionId so subsequent steps can find it
  if (sessionId !== session.id) {
    aliasAreaCheckSession(sessionId, patched);
  }

  (patched as any).originalId = sessionId;
  return patched;
}

export async function POST(req: NextRequest) {
  let sessionIdForUnlock = "";
  const startedAt = Date.now();
  let actionLabel = "unknown";

  try {
    ensureFeatureEnabled();

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    if (isRateLimited(`step:${ip}`)) {
      throw new AreaCheckError("RATE_LIMITED", "Too many requests", { retryable: true });
    }

    const body = await req.json();
    const parsed = stepSchema.safeParse(body);
    if (!parsed.success) {
      throw new AreaCheckError("VALIDATION_ERROR", "Invalid step payload");
    }

    const payload = parsed.data;
    actionLabel = payload.action;

    if (payload.action === "GO_BACK") {
      const session = getOrCreateSession(
        payload.sessionId,
        {},
        "ADDRESS_CANDIDATES_READY",
      );
      sessionIdForUnlock = session.id;

      patchAreaCheckSession(session.id, {
        state: "ADDRESS_CANDIDATES_READY",
        selectedCandidateId: payload.candidatePath || undefined,
        addressCandidates: payload.addressCandidates,
        result: undefined,
      });

      return NextResponse.json({ state: "ADDRESS_CANDIDATES_READY", ok: true });
    }

    if (payload.action === "SEARCH_BY_POSTAL") {
      const normalizedPostalCode = normalizePostalCode(payload.postalCode);
      if (normalizedPostalCode.length !== 7) {
        throw new AreaCheckError("VALIDATION_ERROR", "Postal code must be 7 digits");
      }

      const session = getOrCreateSession(
        payload.sessionId,
        { service: payload.service, housingType: payload.housingType },
        "SERVICE_SELECTED",
      );
      sessionIdForUnlock = session.id;

      if (!acquireSessionLock(session.id)) {
        throw new AreaCheckError("CONCURRENT_STEP_RUNNING", "Another step is already running", {
          retryable: true,
        });
      }

      transitionAreaCheckSession(session.id, "SEARCHING_POSTAL");
      patchAreaCheckSession(session.id, {
        postalCode: normalizedPostalCode,
        selectedCandidateId: undefined,
        addressCandidates: undefined,
        result: undefined,
      });

      let result: Awaited<ReturnType<typeof searchAddressCandidates>>;
      const provider = resolveProvider(normalizedPostalCode);
      const shouldCacheSearch = provider !== "ntt_west";
      const cacheKey = `search:${session.service}:${session.housingType}:${normalizedPostalCode}`;
      const cached = shouldCacheSearch ? getCache<typeof result>(cacheKey) : null;
      if (cached !== null) {
        result = cached;
      } else {
        result = await runWithSafeTimeout(
          searchAddressCandidates(
            session.service,
            session.housingType,
            normalizedPostalCode,
          ),
          remainingMs(startedAt),
          "Search timed out",
        );
        if (shouldCacheSearch) {
          setCache(cacheKey, result);
        }
      }

      patchAreaCheckSession(session.id, {
        lastRawTextSnippet: result.rawTextSnippet,
        lastRawHtmlSnippet: result.rawHtmlSnippet,
      });

      if (result.immediateResult) {
        transitionAreaCheckSession(session.id, "RESULT_READY");
        patchAreaCheckSession(session.id, { result: result.immediateResult });

        return NextResponse.json({
          state: "RESULT_READY",
          result: result.immediateResult,
          resolvedAddress: result.resolvedAddress || undefined,
          capturedAt: new Date().toISOString(),
        });
      }

      if (!result.candidates.length) {
        transitionAreaCheckSession(session.id, "FAILED");
        throw new AreaCheckError("NO_ADDRESS_FOUND", "No address candidates found", {
          fallback: buildFallback(
            "住所候補が見つかりませんでした。公式ページでご確認ください。",
            {
              service: session.service,
              housingType: session.housingType,
              postalCode: normalizedPostalCode,
            },
          ),
        });
      }

      transitionAreaCheckSession(session.id, "ADDRESS_CANDIDATES_READY");
      patchAreaCheckSession(session.id, { addressCandidates: result.candidates });

      return NextResponse.json({
        state: "ADDRESS_CANDIDATES_READY",
        addressCandidates: result.candidates,
        resolvedAddress: result.resolvedAddress || undefined,
        nextAction: "SELECT_ADDRESS_CANDIDATE",
      });
    }

    // SELECT_ADDRESS_CANDIDATE
    const session = getOrCreateSession(
      payload.sessionId,
      {
        service: payload.service,
        housingType: payload.housingType,
        postalCode: payload.postalCode,
        addressCandidates: payload.addressCandidates,
      },
      "ADDRESS_CANDIDATES_READY",
    );
    sessionIdForUnlock = session.id;

    const expectedState = expectedStateForAction(payload.action);
    if (!matchesExpectedState(session.state, expectedState)) {
      // Idempotent behavior: if result is already ready, return it instead of 500.
      if (session.state === "RESULT_READY" && session.result) {
        return NextResponse.json({
          state: "RESULT_READY",
          result: session.result,
          resolvedAddress: undefined,
          capturedAt: new Date().toISOString(),
        });
      }
      throw new AreaCheckError(
        "CONCURRENT_STEP_RUNNING",
        `Invalid state for ${payload.action}: ${session.state}`,
        { retryable: true },
      );
    }

    if (!acquireSessionLock(session.id)) {
      throw new AreaCheckError("CONCURRENT_STEP_RUNNING", "Another step is already running", {
        retryable: true,
      });
    }

    transitionAreaCheckSession(session.id, "RESOLVING_RESULT");

    const candidates = session.addressCandidates ?? payload.addressCandidates ?? [];
    const selected = candidates.find((c) => c.id === payload.candidateId);
    if (!selected && candidates.length > 0) {
      throw new AreaCheckError("VALIDATION_ERROR", "Candidate ID is invalid");
    }

    const selectedPath = session.selectedCandidateId
      ? `${session.selectedCandidateId}|${payload.candidateId}`
      : payload.candidatePath
        ? `${payload.candidatePath}|${payload.candidateId}`
        : payload.candidateId;

    let output: Awaited<ReturnType<typeof resolveAddressResult>>;
    const provider = resolveProvider(session.postalCode ?? payload.postalCode ?? "");
    const shouldCacheResolve = provider !== "ntt_west";
    const resolveCacheKey = `result:${session.service}:${session.housingType}:${session.postalCode ?? ""}:${selectedPath}`;
    const cachedResolve = shouldCacheResolve ? getCache<typeof output>(resolveCacheKey) : null;
    if (cachedResolve !== null) {
      output = cachedResolve;
    } else {
      output = await runWithSafeTimeout(
        resolveAddressResult(
          session.service,
          session.housingType,
          session.postalCode ?? payload.postalCode ?? "",
          selectedPath,
        ),
        remainingMs(startedAt),
        "Resolve timed out",
      );
      if (shouldCacheResolve) {
        setCache(resolveCacheKey, output);
      }
    }

    if (output.result) {
      console.info("[area-check.step] resolve returned RESULT_READY", {
        sessionId: session.id,
        selectedPath,
        resolvedAddress: output.resolvedAddress || null,
        detailsCount: output.result.details?.length ?? 0,
      });
      transitionAreaCheckSession(session.id, "RESULT_READY");
      patchAreaCheckSession(session.id, {
        selectedCandidateId: selectedPath,
        result: output.result,
        lastRawTextSnippet: output.rawTextSnippet,
        lastRawHtmlSnippet: output.rawHtmlSnippet,
      });

      return NextResponse.json({
        state: "RESULT_READY",
        result: output.result,
        resolvedAddress: output.resolvedAddress || undefined,
        capturedAt: new Date().toISOString(),
      });
    }

    if (output.nextCandidates && output.nextCandidates.length > 0) {
      console.info("[area-check.step] resolve returned ADDRESS_CANDIDATES_READY", {
        sessionId: session.id,
        selectedPath,
        nextCandidates: output.nextCandidates.length,
        resolvedAddress: output.resolvedAddress || null,
      });
      transitionAreaCheckSession(session.id, "ADDRESS_CANDIDATES_READY");
      patchAreaCheckSession(session.id, {
        selectedCandidateId: selectedPath,
        addressCandidates: output.nextCandidates,
        lastRawTextSnippet: output.rawTextSnippet,
        lastRawHtmlSnippet: output.rawHtmlSnippet,
      });

      return NextResponse.json({
        state: "ADDRESS_CANDIDATES_READY",
        addressCandidates: output.nextCandidates,
        resolvedAddress: output.resolvedAddress || undefined,
        nextAction: "SELECT_ADDRESS_CANDIDATE",
      });
    }

    throw new AreaCheckError("UPSTREAM_CHANGED", "No result and no next candidates");
  } catch (error) {
    if (
      !(error instanceof AreaCheckError) &&
      error instanceof Error &&
      error.message.includes("INVALID_STATE_TRANSITION")
    ) {
      error = new AreaCheckError("CONCURRENT_STEP_RUNNING", error.message, {
        retryable: true,
      });
    }
    if (error instanceof AreaCheckError && sessionIdForUnlock) {
      patchAreaCheckSession(sessionIdForUnlock, { lastErrorCode: error.code });
    }

    if (sessionIdForUnlock) {
      const current = getAreaCheckSession(sessionIdForUnlock);
      if (current) {
        const isRetryable = error instanceof AreaCheckError && error.retryable;
        if (current.state === "RESOLVING_RESULT" && isRetryable) {
          try {
            transitionAreaCheckSession(sessionIdForUnlock, "ADDRESS_CANDIDATES_READY");
          } catch {
            try { transitionAreaCheckSession(sessionIdForUnlock, "FAILED"); } catch { /* noop */ }
          }
        } else if (
          current.state === "SEARCHING_POSTAL" ||
          current.state === "RESOLVING_RESULT"
        ) {
          try {
            transitionAreaCheckSession(sessionIdForUnlock, "FAILED");
          } catch { /* noop */ }
        }
      }
    }

    if (
      error instanceof AreaCheckError &&
      (error.code === "UPSTREAM_CHANGED" || error.code === "UPSTREAM_ERROR")
    ) {
      const current = sessionIdForUnlock
        ? getAreaCheckSession(sessionIdForUnlock)
        : null;
      const fallbackError = new AreaCheckError(
        "NO_ADDRESS_FOUND",
        "自動判定に失敗しました。公式ページでご確認ください。",
        {
          retryable: true,
          fallback: buildFallback(
            "自動判定に失敗しました。公式ページでご確認ください。",
            {
              service: current?.service,
              housingType: current?.housingType,
              postalCode: current?.postalCode,
            },
          ),
        },
      );
      return errorResponse(fallbackError, current?.state);
    }

    if (error instanceof AreaCheckError) {
      console.error("[area-check.step] failed", {
        sessionId: sessionIdForUnlock || null,
        action: actionLabel,
        errorCode: error.code,
        durationMs: Date.now() - startedAt,
      });
    } else {
      console.error("[area-check.step] failed", {
        sessionId: sessionIdForUnlock || null,
        action: actionLabel,
        errorCode: "INTERNAL_ERROR",
        durationMs: Date.now() - startedAt,
      });
    }
    return errorResponse(error);
  } finally {
    console.info("[area-check.step] done", {
      sessionId: sessionIdForUnlock || null,
      action: actionLabel,
      durationMs: Date.now() - startedAt,
    });
    if (sessionIdForUnlock) {
      releaseSessionLock(sessionIdForUnlock);
    }
  }
}
