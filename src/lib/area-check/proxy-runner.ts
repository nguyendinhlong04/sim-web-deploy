import type { Browser } from "playwright-core";
import { AreaCheckError } from "@/lib/area-check/errors";
import { normalizePostalCode } from "@/lib/area-check/normalizers";
import { resolveProvider, getUpstreamUrl } from "@/lib/area-check/postal-router";
import { searchEast, resolveEast } from "@/lib/area-check/ntt-east-runner";
import { searchWest, resolveWest, searchAndResolveWest } from "@/lib/area-check/ntt-west-runner";
import { searchWestHttp, resolveWestHttp } from "@/lib/area-check/ntt-west-http";
import type {
  AddressCandidate,
  AreaCheckHousingType,
  AreaCheckResult,
  AreaCheckService,
} from "@/lib/area-check/types";

const IS_VERCEL = !!process.env.VERCEL;
let sharedBrowserPromise: Promise<Browser> | null = null;

export { getUpstreamUrl };

export const SOFTBANK_AREA_CHECK_URL = "https://flets.com/app_new/cao/SelectAddress";

type SearchByPostalOutput = {
  candidates: AddressCandidate[];
  rawTextSnippet: string;
  rawHtmlSnippet: string;
  immediateResult?: AreaCheckResult;
  resolvedAddress?: string;
};

type ResolveByCandidateOutput = {
  result?: AreaCheckResult;
  nextCandidates?: AddressCandidate[];
  rawTextSnippet: string;
  rawHtmlSnippet: string;
  resolvedAddress?: string;
};

const BLOCKED_RESOURCE_TYPES = new Set(["image", "font", "media"]);

async function setupPage(context: any) {
  const page = await context.newPage();
  page.setDefaultTimeout(IS_VERCEL ? 12000 : 8000);
  await page.route("**/*", (route: any) => {
    const type = route.request().resourceType();
    if (BLOCKED_RESOURCE_TYPES.has(type)) return route.abort();
    return route.continue();
  });
  return page;
}

async function getSharedBrowser(): Promise<Browser> {
  if (!sharedBrowserPromise) {
    sharedBrowserPromise = (async () => {
      if (IS_VERCEL) {
        const chromiumBinary = (await import("@sparticuz/chromium")).default as any;
        chromiumBinary.setHeadlessMode = true;
        chromiumBinary.setGraphicsMode = false;
        const execPath = await chromiumBinary.executablePath();
        console.info("[area-check] chromium binary resolved:", execPath);

        const { chromium } = await import("playwright-core");
        return chromium.launch({
          args: [
            ...chromiumBinary.args,
            "--disable-dev-shm-usage",
            "--disable-gpu",
            "--single-process",
          ],
          executablePath: execPath,
          headless: true,
        });
      }

      const { chromium } = await import("playwright-core");
      try {
        return await chromium.launch({ headless: true });
      } catch {
        try {
          return await chromium.launch({ channel: "msedge", headless: true });
        } catch {
          return await chromium.launch({ channel: "chrome", headless: true });
        }
      }
    })().catch((err) => {
      sharedBrowserPromise = null;
      throw new AreaCheckError(
        "INTERNAL_ERROR",
        `Browser launch failed: ${err?.message ?? err}`,
      );
    });
  }
  return sharedBrowserPromise;
}

async function runWithBrowser<T>(fn: (page: any) => Promise<T>): Promise<T> {
  let browser;
  try {
    browser = await getSharedBrowser();
  } catch (err) {
    console.error("[area-check] browser launch error:", (err as any)?.message ?? err);
    throw err;
  }

  let context;
  try {
    context = await browser.newContext();
  } catch (err) {
    console.error("[area-check] newContext failed, resetting browser:", (err as any)?.message);
    sharedBrowserPromise = null;
    throw new AreaCheckError("INTERNAL_ERROR", `Browser context failed: ${(err as any)?.message}`);
  }

  const page = await setupPage(context);
  try {
    return await fn(page);
  } finally {
    // On Vercel with --single-process, context.close() can kill the browser.
    // Close just the page; the context will be GC'd when the function ends.
    await page.close().catch(() => {});
    if (!IS_VERCEL) {
      await context.close().catch(() => {});
    }
  }
}

// --------------- public API (same signatures as before) ---------------

export async function searchAddressCandidates(
  _service: AreaCheckService,
  housingType: AreaCheckHousingType,
  postalCode: string,
): Promise<SearchByPostalOutput> {
  const postal = normalizePostalCode(postalCode);
  const provider = resolveProvider(postal);

  try {
    if (provider === "ntt_west") {
      try {
        return await searchWestHttp(postal);
      } catch (httpErr) {
        console.warn("[area-check] HTTP search failed, falling back to browser:", (httpErr as any)?.message);
        return await runWithBrowser((page) => searchWest(page, postal));
      }
    }
    return await runWithBrowser((page) => searchEast(page, postal));
  } catch (error) {
    if (error instanceof AreaCheckError) throw error;
    const msg = (error as any)?.message ?? String(error);
    console.error("[area-check] search failed:", provider, msg);
    throw new AreaCheckError("UPSTREAM_TIMEOUT", `Search failed: ${msg}`, {
      retryable: true,
    });
  }
}

function extractLabelFromCandidateId(candidateId: string): string {
  try {
    const parsed = JSON.parse(candidateId);
    if (parsed.addressName) return parsed.addressName;
  } catch { /* not JSON, use as-is */ }
  return candidateId;
}

export async function resolveAddressResult(
  _service: AreaCheckService,
  housingType: AreaCheckHousingType,
  postalCode: string,
  candidatePath: string,
): Promise<ResolveByCandidateOutput> {
  const postal = normalizePostalCode(postalCode);
  const provider = resolveProvider(postal);

  try {
    if (provider === "ntt_west") {
      try {
        return await resolveWestHttp(postal, candidatePath, housingType);
      } catch (httpErr) {
        console.warn("[area-check] HTTP resolve failed, falling back to single-session browser:", (httpErr as any)?.message);
        const browserLabel = candidatePath
          .split("|")
          .map(extractLabelFromCandidateId)
          .join("|");
        // Use single-session approach to avoid double-search rate limiting
        return await runWithBrowser((page) =>
          searchAndResolveWest(page, postal, browserLabel.split("|")[0], housingType),
        );
      }
    }
    return await runWithBrowser((page) =>
      resolveEast(page, postal, candidatePath, housingType),
    );
  } catch (error) {
    if (error instanceof AreaCheckError) throw error;
    const msg = (error as any)?.message ?? String(error);
    console.error("[area-check] resolve failed:", provider, msg);
    throw new AreaCheckError("UPSTREAM_ERROR", `Resolve failed: ${msg}`, {
      retryable: true,
    });
  }
}

export async function searchAddressCandidatesLive(
  _sessionId: string,
  service: AreaCheckService,
  housingType: AreaCheckHousingType,
  postalCode: string,
): Promise<SearchByPostalOutput> {
  return searchAddressCandidates(service, housingType, postalCode);
}

export async function resolveAddressResultLive(
  _sessionId: string,
  candidateId: string,
): Promise<ResolveByCandidateOutput> {
  void candidateId;
  throw new AreaCheckError("UPSTREAM_CHANGED", "Live runner not supported", {
    retryable: true,
  });
}

export async function disposeLiveRunnerSession(_sessionId: string) {
  /* no-op – FLETS runners are stateless */
}

