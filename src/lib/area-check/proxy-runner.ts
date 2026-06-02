import type { Browser } from "playwright-core";
import { AreaCheckError } from "@/lib/area-check/errors";
import { normalizePostalCode } from "@/lib/area-check/normalizers";
import { resolveProvider, getUpstreamUrl, type FletsProvider } from "@/lib/area-check/postal-router";
import { searchEast, stepEast, stepEastBanchi } from "@/lib/area-check/ntt-east-runner";
import { bootstrapWest, westSearch, westStep } from "@/lib/area-check/ntt-west-runner";
import type {
  AddressCandidate,
  AreaCheckHousingType,
  AreaCheckResult,
  AreaCheckService,
  AreaCheckUpstream,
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
  upstream?: AreaCheckUpstream;
};

type ResolveByCandidateOutput = {
  result?: AreaCheckResult;
  nextCandidates?: AddressCandidate[];
  needsBanchi?: boolean;
  rawTextSnippet: string;
  rawHtmlSnippet: string;
  resolvedAddress?: string;
  upstream?: AreaCheckUpstream;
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
// Keep the live page alive as long as the session itself (session TTL is 10min)
// so a slow user doesn't lose the browser page mid-drilldown.
const PAGE_TTL_MS = 10 * 60 * 1000;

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

// Run a throwaway browser page just long enough to mint valid upstream cookies,
// then close it. West never keeps a live page — its steps are pure-node.
async function withBootstrapPage<T>(fn: (page: any) => Promise<T>): Promise<T> {
  const browser = await getSharedBrowser();
  let context;
  try {
    context = await browser.newContext();
  } catch (err) {
    sharedBrowserPromise = null;
    throw new AreaCheckError("INTERNAL_ERROR", `Browser context failed: ${(err as any)?.message}`);
  }
  const page = await setupPage(context);
  try {
    return await fn(page);
  } finally {
    page.close().catch(() => {});
    if (!IS_VERCEL) context.close().catch(() => {});
  }
}

export function resolveProviderForPostal(postalCode: string): FletsProvider {
  return resolveProvider(normalizePostalCode(postalCode));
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

  // West: transient browser bootstrap → pure-node search (stateless after this).
  // The bootstrap (datacenter IP → flets-w.com behind an F5 WAF) is flaky on
  // serverless: a single attempt often lands on /cmn/busy or times out. Retry the
  // whole bootstrap+search a few times before surfacing the fallback.
  if (provider === "ntt_west") {
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt > 0) await new Promise((r) => setTimeout(r, 1200 + attempt * 1200));
      try {
        const { cookies, csrf } = await withBootstrapPage((page) => bootstrapWest(page));
        const upstream: AreaCheckUpstream = { cookies, csrf, sel: {}, level: "", chomeList: [] };
        const { candidates } = await westSearch(upstream, postal);
        return {
          candidates,
          rawTextSnippet: candidates.map((c) => c.label).join(" / ").slice(0, 4000),
          rawHtmlSnippet: "",
          upstream,
        };
      } catch (error) {
        lastError = error;
        // A genuine "no address for this postal" is final — don't retry it.
        if (error instanceof AreaCheckError && error.code === "NO_ADDRESS_FOUND") throw error;
        console.warn(`[area-check] west search attempt ${attempt} failed:`, (error as any)?.message);
      }
    }
    if (lastError instanceof AreaCheckError) throw lastError;
    const msg = (lastError as any)?.message ?? String(lastError);
    console.error("[area-check] west search failed after retries:", msg);
    throw new AreaCheckError("UPSTREAM_TIMEOUT", `Search failed: ${msg}`, { retryable: true });
  }

  // East: keep a live browser page for the duration of the flow.
  const lp = await createLivePage(sessionId, provider);
  try {
    return await searchEast(lp.page, postal);
  } catch (error) {
    disposeLiveRunnerSession(sessionId);
    if (error instanceof AreaCheckError) throw error;
    const msg = (error as any)?.message ?? String(error);
    console.error("[area-check] east search failed:", msg);
    throw new AreaCheckError("UPSTREAM_TIMEOUT", `Search failed: ${msg}`, { retryable: true });
  }
}

export async function resolveAddressResult(
  sessionId: string,
  _service: AreaCheckService,
  _housingType: AreaCheckHousingType,
  _postalCode: string,
  candidateId: string,
  upstream?: AreaCheckUpstream,
): Promise<ResolveByCandidateOutput> {
  // West: pure-node using the serializable upstream blob — any instance, no page.
  if (upstream && upstream.cookies) {
    try {
      const r = await westStep(upstream, candidateId);
      return { ...r, upstream };
    } catch (error) {
      if (error instanceof AreaCheckError) throw error;
      const msg = (error as any)?.message ?? String(error);
      console.error("[area-check] west step failed:", msg);
      throw new AreaCheckError("UPSTREAM_ERROR", `Step failed: ${msg}`, { retryable: true });
    }
  }

  // East: needs the instance-local live page.
  const lp = getLivePage(sessionId);
  if (!lp) {
    throw new AreaCheckError("SESSION_EXPIRED", "Browser page expired, please search again", {
      retryable: true,
    });
  }
  try {
    return await stepEast(lp.page, candidateId);
  } catch (error) {
    disposeLiveRunnerSession(sessionId);
    if (error instanceof AreaCheckError) throw error;
    const msg = (error as any)?.message ?? String(error);
    console.error("[area-check] east step failed:", msg);
    throw new AreaCheckError("UPSTREAM_ERROR", `Step failed: ${msg}`, { retryable: true });
  }
}

// NTT East only: submit the typed banchi/号 + dwelling type on the
// InputAddressNum page, then continue to building/room/result.
export async function resolveBanchiInput(
  sessionId: string,
  banchi: { num1: string; num2?: string; num3?: string },
  buildingType: "1" | "2",
): Promise<ResolveByCandidateOutput> {
  const lp = getLivePage(sessionId);
  if (!lp) {
    throw new AreaCheckError("SESSION_EXPIRED", "Browser page expired, please search again", {
      retryable: true,
    });
  }
  if (lp.provider !== "ntt_east") {
    throw new AreaCheckError("VALIDATION_ERROR", "Banchi input is only for NTT East");
  }

  try {
    return await stepEastBanchi(lp.page, banchi, buildingType);
  } catch (error) {
    disposeLiveRunnerSession(sessionId);
    if (error instanceof AreaCheckError) throw error;
    const msg = (error as any)?.message ?? String(error);
    console.error("[area-check] banchi step failed:", msg);
    throw new AreaCheckError("UPSTREAM_ERROR", `Banchi step failed: ${msg}`, { retryable: true });
  }
}
