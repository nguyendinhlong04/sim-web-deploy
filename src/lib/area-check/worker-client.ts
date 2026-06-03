import { AreaCheckError } from "@/lib/area-check/errors";
import type { AreaCheckErrorCode } from "@/lib/area-check/types";

/**
 * When AREA_CHECK_WORKER_URL is set, the Vercel API delegates the actual NTT
 * browser work to a persistent worker (GCP Cloud Run) instead of launching a
 * browser in the serverless function. All NTT traffic then egresses from the
 * worker's IP (which can sit behind residential proxies), avoiding the F5 WAF
 * datacenter block + serverless cold-start + East multi-instance issues.
 *
 * The worker runs the SAME proxy-runner code (one shared codebase): it just has
 * no AREA_CHECK_WORKER_URL (and sets AREA_CHECK_IS_WORKER=1), so it executes
 * locally instead of delegating.
 */

const WORKER_URL = process.env.AREA_CHECK_WORKER_URL?.replace(/\/$/, "");
const WORKER_SECRET = process.env.AREA_CHECK_WORKER_SECRET || "";

export function workerEnabled(): boolean {
  return !!WORKER_URL && process.env.AREA_CHECK_IS_WORKER !== "1";
}

export async function callWorker<T>(op: "search" | "resolve" | "banchi", payload: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${WORKER_URL}/${op}`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-worker-secret": WORKER_SECRET },
      body: JSON.stringify(payload),
      // The worker may take a while (browser bootstrap + drill-down); allow it.
      signal: AbortSignal.timeout(55_000),
    });
  } catch (e) {
    throw new AreaCheckError("UPSTREAM_TIMEOUT", `Worker unreachable: ${(e as { message?: string })?.message}`, {
      retryable: true,
    });
  }

  const j = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    data?: T;
    error?: { code?: AreaCheckErrorCode; message?: string; retryable?: boolean; fallback?: AreaCheckError["fallback"] };
  };

  if (j.ok) return j.data as T;

  const e = j.error || {};
  throw new AreaCheckError(e.code || "UPSTREAM_ERROR", e.message || "Worker call failed", {
    retryable: e.retryable,
    fallback: e.fallback,
  });
}
