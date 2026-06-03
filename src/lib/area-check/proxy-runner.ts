import type { Browser } from "playwright-core";
import { AreaCheckError } from "@/lib/area-check/errors";
import { normalizePostalCode } from "@/lib/area-check/normalizers";
import { resolveProvider, getUpstreamUrl, type FletsProvider } from "@/lib/area-check/postal-router";
import { searchEast, stepEast, stepEastBanchi } from "@/lib/area-check/ntt-east-runner";
import { bootstrapWest, westSearch, westStep } from "@/lib/area-check/ntt-west-runner";
import {
  pickProxy,
  proxyCount,
  proxyUrl,
  playwrightProxy,
  markProxyResult,
  type ProxyRec,
} from "@/lib/area-check/proxy-pool";
import { workerEnabled, callWorker } from "@/lib/area-check/worker-client";
import type {
  AddressCandidate,
  AreaCheckHousingType,
  AreaCheckResult,
  AreaCheckService,
  AreaCheckUpstream,
} from "@/lib/area-check/types";

const IS_VERCEL = !!process.env.VERCEL;
// One browser per proxy (key = proxy id, "direct" for no proxy). Reused across
// sessions so we don't relaunch chromium per request.
const browsers = new Map<string, Promise<Browser>>();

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

async function launchBrowser(proxy: ProxyRec | null): Promise<Browser> {
  const proxyCfg = proxy ? (playwrightProxy(proxy) as any) : undefined;
  if (IS_VERCEL) {
    const chromiumBinary = (await import("@sparticuz/chromium")).default as any;
    chromiumBinary.setHeadlessMode = true;
    chromiumBinary.setGraphicsMode = false;
    const execPath = await chromiumBinary.executablePath();
    console.info("[area-check] chromium binary resolved:", execPath, "proxy:", proxy?.host ?? "direct");

    const { chromium } = await import("playwright-core");
    return chromium.launch({
      args: [...chromiumBinary.args, "--disable-dev-shm-usage", "--disable-gpu", "--single-process"],
      executablePath: execPath,
      headless: true,
      ...(proxyCfg ? { proxy: proxyCfg } : {}),
    });
  }

  const { chromium } = await import("playwright-core");
  const base = { headless: true, ...(proxyCfg ? { proxy: proxyCfg } : {}) };
  try {
    return await chromium.launch(base);
  } catch {
    try {
      return await chromium.launch({ ...base, channel: "msedge" });
    } catch {
      return await chromium.launch({ ...base, channel: "chrome" });
    }
  }
}

function getBrowserForProxy(proxy: ProxyRec | null): Promise<Browser> {
  const key = proxy?.id ?? "direct";
  let p = browsers.get(key);
  if (!p) {
    p = launchBrowser(proxy).catch((err) => {
      browsers.delete(key);
      throw new AreaCheckError("INTERNAL_ERROR", `Browser launch failed: ${err?.message ?? err}`);
    });
    browsers.set(key, p);
  }
  return p;
}

function dropBrowser(proxy: ProxyRec | null): void {
  const key = proxy?.id ?? "direct";
  const p = browsers.get(key);
  browsers.delete(key);
  p?.then((b) => b.close().catch(() => {})).catch(() => {});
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

async function createLivePage(
  sessionId: string,
  provider: FletsProvider,
  proxy: ProxyRec | null,
): Promise<LivePage> {
  cleanExpiredPages();

  // Close existing page for this session if any
  const old = livePages.get(sessionId);
  if (old) {
    old.page.close().catch(() => {});
    if (!IS_VERCEL) old.context.close().catch(() => {});
    livePages.delete(sessionId);
  }

  const browser = await getBrowserForProxy(proxy);
  let context;
  try {
    context = await browser.newContext();
  } catch (err) {
    dropBrowser(proxy);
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
async function withBootstrapPage<T>(proxy: ProxyRec | null, fn: (page: any) => Promise<T>): Promise<T> {
  const browser = await getBrowserForProxy(proxy);
  let context;
  try {
    context = await browser.newContext();
  } catch (err) {
    dropBrowser(proxy);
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
  if (workerEnabled()) {
    return callWorker<SearchByPostalOutput>("search", {
      sessionId,
      service: _service,
      housingType: _housingType,
      postalCode,
    });
  }
  const postal = normalizePostalCode(postalCode);
  const provider = resolveProvider(postal);

  // West: transient browser bootstrap → pure-node search. NTT's F5 WAF blocks
  // datacenter IPs intermittently, so we rotate across residential proxies and
  // fail over: pick a proxy → bootstrap+search → on /cmn/busy etc. mark it failed
  // and try the next. With no proxies configured it falls back to direct.
  if (provider === "ntt_west") {
    const tried = new Set<string>();
    const nProxies = await proxyCount();
    const maxAttempts = nProxies > 0 ? Math.min(nProxies + 1, 5) : 3;
    let lastError: unknown;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (attempt > 0) await new Promise((r) => setTimeout(r, 800 + attempt * 600));
      const proxy = await pickProxy(tried);
      if (proxy) tried.add(proxy.id);
      const pUrl = proxy ? proxyUrl(proxy) : undefined;
      try {
        const { cookies, csrf } = await withBootstrapPage(proxy, (page) => bootstrapWest(page));
        const upstream: AreaCheckUpstream = { cookies, csrf, sel: {}, level: "", chomeList: [], proxyUrl: pUrl };
        const { candidates } = await westSearch(upstream, postal);
        if (proxy) markProxyResult(proxy.id, true);
        return {
          candidates,
          rawTextSnippet: candidates.map((c) => c.label).join(" / ").slice(0, 4000),
          rawHtmlSnippet: "",
          upstream,
        };
      } catch (error) {
        lastError = error;
        // "No address for this postal" means the proxy WORKED (NTT answered) — it's
        // final, not a proxy fault.
        const isNoAddr = error instanceof AreaCheckError && error.code === "NO_ADDRESS_FOUND";
        if (proxy) markProxyResult(proxy.id, isNoAddr, (error as any)?.message);
        if (isNoAddr) throw error;
        console.warn(`[area-check] west search attempt ${attempt} (proxy ${proxy?.host ?? "direct"}) failed:`, (error as any)?.message);
      }
    }
    if (lastError instanceof AreaCheckError) throw lastError;
    const msg = (lastError as any)?.message ?? String(lastError);
    console.error("[area-check] west search failed after retries:", msg);
    throw new AreaCheckError("UPSTREAM_TIMEOUT", `Search failed: ${msg}`, { retryable: true });
  }

  // East: keep a live browser page (bound to the chosen proxy) for the flow;
  // rotate proxy on failure.
  {
    const tried = new Set<string>();
    const nProxies = await proxyCount();
    const maxAttempts = nProxies > 0 ? Math.min(nProxies + 1, 3) : 1;
    let lastError: unknown;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (attempt > 0) await new Promise((r) => setTimeout(r, 800));
      const proxy = await pickProxy(tried);
      if (proxy) tried.add(proxy.id);
      try {
        const lp = await createLivePage(sessionId, provider, proxy);
        const r = await searchEast(lp.page, postal);
        if (proxy) markProxyResult(proxy.id, true);
        return r;
      } catch (error) {
        lastError = error;
        const isNoAddr = error instanceof AreaCheckError && error.code === "NO_ADDRESS_FOUND";
        if (proxy) markProxyResult(proxy.id, isNoAddr, (error as any)?.message);
        disposeLiveRunnerSession(sessionId);
        if (isNoAddr) throw error;
        console.warn(`[area-check] east search attempt ${attempt} (proxy ${proxy?.host ?? "direct"}) failed:`, (error as any)?.message);
      }
    }
    if (lastError instanceof AreaCheckError) throw lastError;
    const msg = (lastError as any)?.message ?? String(lastError);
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
  if (workerEnabled()) {
    return callWorker<ResolveByCandidateOutput>("resolve", {
      sessionId,
      service: _service,
      housingType: _housingType,
      postalCode: _postalCode,
      candidateId,
      upstream,
    });
  }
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
  if (workerEnabled()) {
    return callWorker<ResolveByCandidateOutput>("banchi", { sessionId, banchi, buildingType });
  }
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
