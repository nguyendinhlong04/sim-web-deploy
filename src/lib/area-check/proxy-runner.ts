import type { Browser } from "playwright-core";
import { AreaCheckError } from "@/lib/area-check/errors";
import { normalizePostalCode } from "@/lib/area-check/normalizers";
import { resolveProvider, getUpstreamUrl, type FletsProvider } from "@/lib/area-check/postal-router";
import { searchEast, stepEast } from "@/lib/area-check/ntt-east-runner";
import { searchWest, stepWest } from "@/lib/area-check/ntt-west-runner";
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

// --------------- Live page pool ---------------

type LivePage = {
  page: any;
  context: any;
  provider: FletsProvider;
  lastUsed: number;
};

const livePages = new Map<string, LivePage>();
const PAGE_TTL_MS = 5 * 60 * 1000;

function cleanExpiredPages() {
  const now = Date.now();
  for (const [id, lp] of livePages) {
    if (now - lp.lastUsed > PAGE_TTL_MS) {
      lp.page.close().catch(() => {});
      if (!IS_VERCEL) lp.context.close().catch(() => {});
      livePages.delete(id);
    }
  }
}

async function createLivePage(sessionId: string, provider: FletsProvider): Promise<LivePage> {
  cleanExpiredPages();

  // Close existing page for this session if any
  const old = livePages.get(sessionId);
  if (old) {
    old.page.close().catch(() => {});
    if (!IS_VERCEL) old.context.close().catch(() => {});
    livePages.delete(sessionId);
  }

  const browser = await getSharedBrowser();
  let context;
  try {
    context = await browser.newContext();
  } catch (err) {
    sharedBrowserPromise = null;
    throw new AreaCheckError("INTERNAL_ERROR", `Browser context failed: ${(err as any)?.message}`);
  }
  const page = await setupPage(context);
  const lp: LivePage = { page, context, provider, lastUsed: Date.now() };
  livePages.set(sessionId, lp);
  return lp;
}

function getLivePage(sessionId: string): LivePage | null {
  const lp = livePages.get(sessionId);
  if (!lp) return null;
  if (Date.now() - lp.lastUsed > PAGE_TTL_MS) {
    lp.page.close().catch(() => {});
    if (!IS_VERCEL) lp.context.close().catch(() => {});
    livePages.delete(sessionId);
    return null;
  }
  lp.lastUsed = Date.now();
  return lp;
}

export function disposeLiveRunnerSession(sessionId: string) {
  const lp = livePages.get(sessionId);
  if (lp) {
    livePages.delete(sessionId);
    lp.page.close().catch(() => {});
    if (!IS_VERCEL) lp.context.close().catch(() => {});
  }
}

// --------------- Throttle for West ---------------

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

// --------------- Public API ---------------

export async function searchAddressCandidates(
  sessionId: string,
  _service: AreaCheckService,
  _housingType: AreaCheckHousingType,
  postalCode: string,
): Promise<SearchByPostalOutput> {
  const postal = normalizePostalCode(postalCode);
  const provider = resolveProvider(postal);

  const lp = await createLivePage(sessionId, provider);
  try {
    if (provider === "ntt_west") {
      return await runWestThrottled(() => searchWest(lp.page, postal));
    }
    return await searchEast(lp.page, postal);
  } catch (error) {
    disposeLiveRunnerSession(sessionId);
    if (error instanceof AreaCheckError) throw error;
    const msg = (error as any)?.message ?? String(error);
    console.error("[area-check] search failed:", provider, msg);
    throw new AreaCheckError("UPSTREAM_TIMEOUT", `Search failed: ${msg}`, { retryable: true });
  }
}

export async function resolveAddressResult(
  sessionId: string,
  _service: AreaCheckService,
  _housingType: AreaCheckHousingType,
  _postalCode: string,
  candidateId: string,
): Promise<ResolveByCandidateOutput> {
  const lp = getLivePage(sessionId);
  if (!lp) {
    throw new AreaCheckError("SESSION_EXPIRED", "Browser page expired, please search again", {
      retryable: true,
    });
  }

  try {
    if (lp.provider === "ntt_east") {
      return await stepEast(lp.page, candidateId);
    }
    return await runWestThrottled(() => stepWest(lp.page, candidateId));
  } catch (error) {
    disposeLiveRunnerSession(sessionId);
    if (error instanceof AreaCheckError) throw error;
    const msg = (error as any)?.message ?? String(error);
    console.error("[area-check] step failed:", lp.provider, msg);
    throw new AreaCheckError("UPSTREAM_ERROR", `Step failed: ${msg}`, { retryable: true });
  }
}
