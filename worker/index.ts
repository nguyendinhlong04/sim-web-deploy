import http from "http";
import {
  searchAddressCandidates,
  resolveAddressResult,
  resolveBanchiInput,
} from "@/lib/area-check/proxy-runner";
import { AreaCheckError } from "@/lib/area-check/errors";

/**
 * Persistent NTT area-check worker (deploy to GCP Cloud Run, max-instances=1).
 *
 * Runs the SAME proxy-runner code as the Next app, but with a real always-warm
 * Chromium and its own controllable egress IP (optionally behind residential
 * proxies from the AreaProxy table). The Vercel API delegates here via HTTP when
 * AREA_CHECK_WORKER_URL is set; this process must NOT set AREA_CHECK_WORKER_URL
 * and MUST set AREA_CHECK_IS_WORKER=1 so it executes locally (no delegation loop).
 *
 * East keeps an in-memory live browser page per session → run a SINGLE instance.
 */

const PORT = parseInt(process.env.PORT || "8080", 10);
const SECRET = process.env.AREA_CHECK_WORKER_SECRET || "";

type ErrBody = { code: string; message: string; retryable?: boolean; fallback?: unknown };

function send(res: http.ServerResponse, status: number, obj: unknown): void {
  const body = JSON.stringify(obj);
  res.writeHead(status, { "content-type": "application/json" });
  res.end(body);
}

function readBody(req: http.IncomingMessage): Promise<any> {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => (data += c));
    req.on("end", () => {
      try {
        resolve(JSON.parse(data || "{}"));
      } catch {
        resolve({});
      }
    });
    req.on("error", () => resolve({}));
  });
}

const server = http.createServer(async (req, res) => {
  const url = (req.url || "").split("?")[0];

  if (req.method === "GET" && url === "/health") {
    return send(res, 200, { ok: true, ts: Date.now() });
  }
  if (req.method !== "POST") {
    return send(res, 404, { ok: false, error: { code: "VALIDATION_ERROR", message: "Not found" } as ErrBody });
  }
  if (SECRET && req.headers["x-worker-secret"] !== SECRET) {
    return send(res, 401, { ok: false, error: { code: "VALIDATION_ERROR", message: "Unauthorized" } as ErrBody });
  }

  const body = await readBody(req);
  try {
    let data: unknown;
    if (url === "/search") {
      data = await searchAddressCandidates(body.sessionId, body.service, body.housingType, body.postalCode);
    } else if (url === "/resolve") {
      data = await resolveAddressResult(
        body.sessionId,
        body.service,
        body.housingType,
        body.postalCode,
        body.candidateId,
        body.upstream,
      );
    } else if (url === "/banchi") {
      data = await resolveBanchiInput(body.sessionId, body.banchi, body.buildingType);
    } else {
      return send(res, 404, { ok: false, error: { code: "VALIDATION_ERROR", message: "Unknown op" } as ErrBody });
    }
    return send(res, 200, { ok: true, data });
  } catch (err) {
    if (err instanceof AreaCheckError) {
      const error: ErrBody = { code: err.code, message: err.message, retryable: err.retryable, fallback: err.fallback };
      return send(res, 200, { ok: false, error });
    }
    const message = (err as { message?: string })?.message || String(err);
    console.error("[worker] error:", message);
    return send(res, 200, { ok: false, error: { code: "INTERNAL_ERROR", message } as ErrBody });
  }
});

server.listen(PORT, () => {
  console.log(`[area-check worker] listening on :${PORT}`);
});
