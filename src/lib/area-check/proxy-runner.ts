import type { Browser } from "playwright-core";
import { AreaCheckError } from "@/lib/area-check/errors";
import { normalizePostalCode } from "@/lib/area-check/normalizers";
import { resolveProvider, getUpstreamUrl } from "@/lib/area-check/postal-router";
import { searchEast, resolveEast } from "@/lib/area-check/ntt-east-runner";
import { searchWest, resolveWest } from "@/lib/area-check/ntt-west-runner";
import type {
  AddressCandidate,
  AreaCheckHousingType,
  AreaCheckResult,
  AreaCheckService,
} from "@/lib/area-check/types";

const IS_VERCEL = !!process.env.VERCEL;
let sharedBrowserPromise: Promise<Browser> | null = null;
let westQueue: Promise<unknown> = Promise.resolve();
let lastWestRunAt = 0;
const WEST_MIN_GAP_MS = IS_VERCEL ? 8000 : 6000;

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

async function runWestThrottled<T>(task: () => Promise<T>): Promise<T> {
  const next = westQueue
    .catch(() => undefined)
    .then(async () => {
      const wait = Math.max(0, WEST_MIN_GAP_MS - (Date.now() - lastWestRunAt));
      if (wait > 0) {
        await new Promise((r) => setTimeout(r, wait));
      }
      try {
        return await task();
      } finally {
        lastWestRunAt = Date.now();
      }
    });
  westQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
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
      return await runWestThrottled(() =>
        runWithBrowser((page) => searchWest(page, postal)),
      );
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
      let lastErr: unknown;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          return await runWestThrottled(() =>
            runWithBrowser((page) =>
              resolveWest(page, postal, candidatePath, housingType),
            ),
          );
        } catch (error) {
          lastErr = error;
          const retryable = error instanceof AreaCheckError && error.retryable;
          if (!retryable || attempt === 1) throw error;
          // Give upstream anti-abuse state time to recover.
          await new Promise((r) => setTimeout(r, 5000 + attempt * 5000));
        }
      }
      throw lastErr;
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

