import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { expectedStateForAction } from "@/lib/area-check/state-machine";
import {
  acquireSessionLock,
  createAreaCheckSession,
  getAreaCheckSession,
  patchAreaCheckSession,
  releaseSessionLock,
  transitionAreaCheckSession,
} from "@/lib/area-check/session-store";
import { normalizePostalCode } from "@/lib/area-check/normalizers";
import {
  disposeLiveRunnerSession,
  resolveAddressResult,
  resolveAddressResultLive,
  searchAddressCandidates,
  searchAddressCandidatesLive,
  SOFTBANK_AREA_CHECK_URL,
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
const USE_STATEFUL_LIVE_RUNNER = process.env.AREA_CHECK_USE_LIVE_RUNNER !== "false";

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
      // Prevent unhandled rejection if task rejects after timeout.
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

function buildFallback(
  message: string,
  prefill?: {
    service?: AreaCheckService;
    housingType?: AreaCheckHousingType;
    postalCode?: string;
  },
): AreaCheckFallback {
  return {
    type: "OPEN_UPSTREAM",
    message,
    upstreamUrl: SOFTBANK_AREA_CHECK_URL,
    prefill,
  };
}

function getOrCreateSession(
  sessionId: string,
  payload: { service?: AreaCheckService; housingType?: AreaCheckHousingType; postalCode?: string; addressCandidates?: { id: string; label: string }[] },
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
      await disposeLiveRunnerSession(payload.sessionId);
      await disposeLiveRunnerSession(session.id);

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
      const cacheKey = `search:${session.service}:${session.housingType}:${normalizedPostalCode}`;
      const cached = getCache<Awaited<ReturnType<typeof searchAddressCandidates>>>(cacheKey);
      if (cached) {
        result = cached;
      } else {
        const timeoutMs = remainingMs(startedAt);
        try {
          if (USE_STATEFUL_LIVE_RUNNER) {
            result = await runWithSafeTimeout(
              searchAddressCandidatesLive(
                session.id,
                session.service,
                session.housingType,
                normalizedPostalCode,
              ),
              timeoutMs,
              "Search timed out",
            );
          } else {
            result = await runWithSafeTimeout(
              searchAddressCandidates(
                session.service,
                session.housingType,
                normalizedPostalCode,
              ),
              timeoutMs,
              "Search timed out",
            );
          }
          setCache(cacheKey, result);
        } catch (liveError) {
          if (liveError instanceof AreaCheckError) {
            console.warn("[area-check.step] live search failed", { sessionId: session.id, errorCode: liveError.code });
          }
          const elapsedAfterLive = Date.now() - startedAt;
          if (elapsedAfterLive > HANDLER_TIMEOUT_MS - 10_000) {
            throw liveError instanceof AreaCheckError ? liveError
              : new AreaCheckError("UPSTREAM_TIMEOUT", "No time for fallback", { retryable: true });
          }
          result = await searchAddressCandidates(
            session.service,
            session.housingType,
            normalizedPostalCode,
          );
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
          fallback: buildFallback("住所候補が見つかりませんでした。公式ページでご確認ください。", {
            service: session.service,
            housingType: session.housingType,
            postalCode: normalizedPostalCode,
          }),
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

    let selectedPath = session.selectedCandidateId
      ? `${session.selectedCandidateId}|${payload.candidateId}`
      : payload.candidatePath
        ? `${payload.candidatePath}|${payload.candidateId}`
        : payload.candidateId;

    let output: Awaited<ReturnType<typeof resolveAddressResult>>;
    const resolveCacheKey = `result:${session.service}:${session.housingType}:${session.postalCode ?? ""}:${selectedPath}`;
    const cachedResolve = getCache<Awaited<ReturnType<typeof resolveAddressResult>>>(resolveCacheKey);
    if (cachedResolve) {
      output = cachedResolve;
    } else {
      const timeoutMs = remainingMs(startedAt);
      try {
        if (USE_STATEFUL_LIVE_RUNNER) {
          output = await runWithSafeTimeout(
            resolveAddressResultLive(session.id, payload.candidateId),
            timeoutMs,
            "Resolve timed out",
          );
        } else {
          output = await runWithSafeTimeout(
            resolveAddressResult(
              session.service,
              session.housingType,
              session.postalCode ?? payload.postalCode ?? "",
              selectedPath,
            ),
            timeoutMs,
            "Resolve timed out",
          );
        }
        setCache(resolveCacheKey, output);
      } catch (liveError) {
        if (liveError instanceof AreaCheckError) {
          console.warn("[area-check.step] live resolve failed", { sessionId: session.id, errorCode: liveError.code });
        }
        const elapsedAfterLive = Date.now() - startedAt;
        if (elapsedAfterLive > HANDLER_TIMEOUT_MS - 10_000) {
          throw liveError instanceof AreaCheckError ? liveError
            : new AreaCheckError("UPSTREAM_TIMEOUT", "No time for fallback", { retryable: true });
        }
        const postal = session.postalCode ?? payload.postalCode ?? "";
        let lastResolveError: unknown = null;
        try {
          output = await resolveAddressResult(
            session.service,
            session.housingType,
            postal,
            selectedPath,
          );
        } catch (resolveError) {
          lastResolveError = resolveError;
          // Upstream occasionally needs an additional same-node traversal
          // before returning the next candidate tier.
          const retryPath = `${selectedPath}|${payload.candidateId}`;
          try {
            output = await resolveAddressResult(
              session.service,
              session.housingType,
              postal,
              retryPath,
            );
            selectedPath = retryPath;
          } catch (retryError) {
            throw retryError ?? lastResolveError;
          }
        }
        setCache(resolveCacheKey, output);
      }
    }

    if (output.result) {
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
            await disposeLiveRunnerSession(sessionIdForUnlock);
          }
        } else if (current.state === "SEARCHING_POSTAL" || current.state === "RESOLVING_RESULT") {
          try {
            transitionAreaCheckSession(sessionIdForUnlock, "FAILED");
          } catch { /* noop */ }
          await disposeLiveRunnerSession(sessionIdForUnlock);
        }
      }
    }
    if (
      error instanceof AreaCheckError &&
      (error.code === "UPSTREAM_CHANGED" || error.code === "UPSTREAM_ERROR")
    ) {
      const current = sessionIdForUnlock ? getAreaCheckSession(sessionIdForUnlock) : null;
      const fallbackError = new AreaCheckError(
        "NO_ADDRESS_FOUND",
        "自動判定に失敗しました。公式ページでご確認ください。",
        {
          retryable: true,
          fallback: buildFallback("自動判定に失敗しました。公式ページでご確認ください。", {
            service: current?.service,
            housingType: current?.housingType,
            postalCode: current?.postalCode,
          }),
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
