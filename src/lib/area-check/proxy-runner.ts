import type { Browser } from "playwright-core";
import { normalizePostalCode, normalizeText, mapResultStatus } from "@/lib/area-check/normalizers";
import { AreaCheckError } from "@/lib/area-check/errors";
import {
  AddressCandidate,
  AreaCheckHousingType,
  AreaCheckResult,
  AreaCheckResultStatus,
  AreaCheckService,
  ServiceResult,
} from "@/lib/area-check/types";

const IS_VERCEL = !!process.env.VERCEL;
const SOFTBANK_AREA_CHECK_URL = "https://www.softbank.jp/internet/special/area-check/?intref=sbhikaritop";
let sharedBrowserPromise: Promise<Browser> | null = null;
const LIVE_SESSION_TTL_MS = 10 * 60 * 1000;
const PAGE_DEFAULT_TIMEOUT_MS = IS_VERCEL ? 12000 : 5000;
const PAGE_NAV_TIMEOUT_MS = IS_VERCEL ? 15000 : 8000;
const WAIT_CANDIDATE_ATTEMPTS = IS_VERCEL ? 20 : 8;
const WAIT_CANDIDATE_POLL_MS = IS_VERCEL ? 500 : 350;
const REAL_CONTENT_DEFAULT_ITERATIONS = IS_VERCEL ? 40 : 12;
const REAL_CONTENT_POLL_MS = IS_VERCEL ? 250 : 150;
const POST_CLICK_WAIT_ITERATIONS = IS_VERCEL ? 40 : 12;
const POST_CLICK_RETRY_ITERATIONS = IS_VERCEL ? 60 : 20;
const SELECT_ATTEMPTS = IS_VERCEL ? 3 : 2;
const SELECT_RETRY_WAIT_MS = IS_VERCEL ? 700 : 400;
const SELECT_AFTER_CLICK_WAIT_MS = IS_VERCEL ? 900 : 600;

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new AreaCheckError("UPSTREAM_TIMEOUT", `${label} timed out after ${ms}ms`, { retryable: true })),
      ms,
    );
    promise.then(
      (v) => { clearTimeout(timer); resolve(v); },
      (e) => { clearTimeout(timer); reject(e); },
    );
  });
}

type LiveRunnerSession = {
  context: any;
  page: any;
  service: AreaCheckService;
  housingType: AreaCheckHousingType;
  postalCode: string;
  updatedAt: number;
};

const liveRunnerSessions = new Map<string, LiveRunnerSession>();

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

function buildUnknownResult(): AreaCheckResult {
  return {
    status: "UNKNOWN",
    title: "エリア判定結果を確認できませんでした",
    details: ["一時的に自動判定できません。公式ページでご確認ください。"],
    serviceResults: [],
    sourceUrl: SOFTBANK_AREA_CHECK_URL,
  };
}

function serviceLabel(service: AreaCheckService) {
  return service === "softbank_hikari" ? "SoftBank 光" : "SoftBank Air";
}

function housingLabel(housingType: AreaCheckHousingType) {
  return housingType === "apartment" ? "集合住宅" : "戸建住宅";
}

async function selectByText(pageText: string, selector: string, page: any) {
  const targets = page.locator(selector);
  const count = await targets.count();
  for (let i = 0; i < count; i += 1) {
    const node = targets.nth(i);
    const text = normalizeText(await node.innerText().catch(() => ""));
    if (text.includes(pageText)) {
      await node.click();
      return true;
    }
  }
  return false;
}

async function chooseServiceAndHousing(
  page: any,
  service: AreaCheckService,
  housingType: AreaCheckHousingType,
) {
  const clickedService =
    (await page.getByText(serviceLabel(service), { exact: false }).first().click().then(() => true).catch(() => false)) ||
    (await selectByText(serviceLabel(service), "label, button, a, li, span, div", page));
  if (!clickedService) {
    throw new AreaCheckError("UPSTREAM_CHANGED", "Failed to choose service", { retryable: true });
  }

  const clickedHousing =
    (await page.getByText(housingLabel(housingType), { exact: false }).first().click().then(() => true).catch(() => false)) ||
    (await selectByText(housingLabel(housingType), "label, button, a, li, span, div", page));
  if (!clickedHousing) {
    throw new AreaCheckError("UPSTREAM_CHANGED", "Failed to choose housing type", { retryable: true });
  }
}

async function fillPostalAndSearch(page: any, postalCode: string) {
  const normalizedPostal = normalizePostalCode(postalCode);
  if (normalizedPostal.length !== 7) {
    throw new AreaCheckError("VALIDATION_ERROR", "Postal code must have 7 digits");
  }

  const postalInput = page
    .locator(
      "input[inputmode='numeric'], input[type='tel'], input[placeholder*='郵便'], input[name*='zip'], input[id*='zip']",
    )
    .first();

  if ((await postalInput.count()) === 0) {
    throw new AreaCheckError("UPSTREAM_CHANGED", "Postal code input not found", { retryable: true });
  }

  const searchButton = page.getByRole("button", { name: /住所検索する/ }).first();
  const inputVariants = [`${normalizedPostal.slice(0, 3)}-${normalizedPostal.slice(3)}`, normalizedPostal];

  let clicked = false;
  for (const zipText of inputVariants) {
    await postalInput.fill(zipText);
    await postalInput.press("Tab");
    await page.waitForTimeout(150);
    if ((await searchButton.count()) > 0 && (await searchButton.isEnabled())) {
      await searchButton.click();
      clicked = true;
      break;
    }
  }

  if (!clicked) {
    throw new AreaCheckError("UPSTREAM_CHANGED", "Search button is disabled", { retryable: true });
  }

  await waitForCandidatesOrResult(page);
}

function extractCandidatesFromBodyText(bodyText: string): AddressCandidate[] {
  const dedupe = (tokens: string[]) => {
    const seen = new Set<string>();
    return tokens.filter((token) => {
      if (!token || seen.has(token)) return false;
      seen.add(token);
      return true;
    });
  };

  const marker = "住所の続きを選択してください";
  const start = bodyText.indexOf(marker);

  const banned = new Set([
    "",
    "任意のワードで絞り込みできます。",
    "前へ戻る",
    "ソフトバンク",
    "SoftBank",
    "Corp.",
    "All",
    "Rights",
    "Reserved.",
    "©",
  ]);

  if (start >= 0) {
    const tail = bodyText.slice(start + marker.length);
    const endMarkers = [
      "該当する住所がない",
      "前へ戻る",
      "ソフトバンク",
      "SoftBank",
      "©",
      "提供エリア検索をやり直す",
      "ページトップへ",
    ];
    const markerIndexes = endMarkers
      .map((endMarker) => tail.indexOf(endMarker))
      .filter((index) => index >= 0);
    const end = markerIndexes.length > 0 ? Math.min(...markerIndexes) : -1;
    const candidateArea = end >= 0 ? tail.slice(0, end) : tail.slice(0, 12000);

    const tokens = dedupe(
      candidateArea
        .split(" ")
        .map((token) => token.trim())
        .filter((token) => {
          if (!token || banned.has(token)) return false;
          if (token.includes("住所の続きを選択してください")) return false;
          if (/[A-Za-z]/.test(token)) return false;
          return token.length <= 80;
        }),
    );
    const cleanedTokens = tokens.filter((token) => {
      if (token.length > 60) return false;
      if (token.includes("リセット")) return false;
      if (token.includes("公式")) return false;
      if (token.includes("確認")) return false;
      if (token.includes("ご留意")) return false;
      return true;
    });
    if (cleanedTokens.length > 0) {
      return cleanedTokens.map((token) => ({ id: token, label: token }));
    }
    if (tokens.length > 0) {
      return tokens.map((token) => ({ id: token, label: token }));
    }

    // Some postal codes move to an implicit single-address state where
    // no explicit candidates are rendered after the marker.
    const postalMatch = bodyText.match(/〒\d{3}-\d{4}/);
    if (postalMatch) {
      const postalEnd = bodyText.indexOf(postalMatch[0]) + postalMatch[0].length;
      if (postalEnd < start) {
        const implied = bodyText
          .slice(postalEnd, start)
          .trim()
          .replace(/\s+/g, " ");
        if (
          implied &&
          !banned.has(implied) &&
          !implied.includes("ソフトバンク") &&
          !implied.includes("住所検索する")
        ) {
          return [{ id: implied, label: implied }];
        }
      }
    }
    return [];
  }

  // Fallback: some states show a short step between postal and "前へ戻る".
  const postalMatch = bodyText.match(/〒\d{3}-\d{4}/);
  const backIndex = bodyText.indexOf("前へ戻る");
  if (postalMatch && backIndex > 0) {
    const from = bodyText.indexOf(postalMatch[0]) + postalMatch[0].length;
    const mid = bodyText.slice(from, backIndex);
    const tokens = dedupe(
      mid
        .split(" ")
        .map((token) => token.trim())
        .filter((token) => token && !banned.has(token) && token.length <= 80),
    );
    return tokens.map((token) => ({ id: token, label: token }));
  }

  return [];
}

async function extractCandidatesFromDOM(page: any): Promise<AddressCandidate[]> {
  const labels: string[] = await page.evaluate(() => {
    const container = document.querySelector(".internet-page-u96-app-box-rounded-corners");
    if (!container) return [];
    const skip = new Set(["前へ戻る", "該当する住所がない", "提供エリア検索をやり直す"]);
    const els = container.querySelectorAll("button");
    return Array.from(els)
      .map((el) => (el.textContent || "").trim())
      .filter((t) => t && !skip.has(t) && t.length <= 120);
  }).catch(() => []);

  if (labels.length > 0) {
    const seen = new Set<string>();
    return labels.filter((l) => {
      const n = normalizeText(l);
      if (!n || seen.has(n)) return false;
      seen.add(n);
      return true;
    }).map((l) => {
      const n = normalizeText(l);
      return { id: n, label: n };
    });
  }

  // Fallback when upstream container/classname changes:
  // infer candidates from visible button labels across the page.
  const globalButtonLabels: string[] = await page.evaluate(() => {
    const skip = new Set([
      "前へ戻る",
      "該当する住所がない",
      "提供エリア検索をやり直す",
      "住所検索する",
      "リセット",
      "閉じる",
      "Close",
    ]);
    const isAddressLike = (text: string) =>
      /[一-龠ぁ-んァ-ン0-9０-９]/.test(text) && !/[A-Za-z]{3,}/.test(text);

    return Array.from(document.querySelectorAll("button"))
      .map((el) => (el.textContent || "").trim().replace(/\s+/g, " "))
      .filter((t) => t && !skip.has(t) && t.length <= 120 && isAddressLike(t));
  }).catch(() => []);

  if (globalButtonLabels.length > 0) {
    const seen = new Set<string>();
    return globalButtonLabels
      .map((l) => normalizeText(l))
      .filter((n) => {
        if (!n || seen.has(n)) return false;
        seen.add(n);
        return true;
      })
      .map((n) => ({ id: n, label: n }));
  }
  return [];
}

async function extractAddressCandidates(page: any): Promise<AddressCandidate[]> {
  const domCandidates = await extractCandidatesFromDOM(page);
  if (domCandidates.length > 0) return domCandidates;
  const bodyText = normalizeText(await getBodyText(page));
  return extractCandidatesFromBodyText(bodyText);
}

function extractResolvedAddressFromBodyText(bodyText: string): string {
  const postalPattern = /〒\d{3}-\d{4}/;
  const postalMatch = bodyText.match(postalPattern);
  if (postalMatch) {
    const postalEnd = bodyText.indexOf(postalMatch[0]) + postalMatch[0].length;
    const afterPostal = bodyText.slice(postalEnd).trim();
    const endMarkers = [
      "住所の続きを選択してください",
      "1ギガ サービス",
      "10ギガ サービス",
      "ご留意事項",
      "前へ戻る",
      "提供エリア検索をやり直す",
      "ソフトバンク ©",
      "ソフトバンク",
    ];
    const indexes = endMarkers
      .map((marker) => afterPostal.indexOf(marker))
      .filter((idx) => idx >= 0);
    const end = indexes.length > 0 ? Math.min(...indexes) : -1;
    const address = (end >= 0 ? afterPostal.slice(0, end) : afterPostal)
      .trim()
      .replace(/\s+/g, " ");
    if (address) {
      return address;
    }
  }

  return "";
}

async function extractResolvedAddress(page: any): Promise<string> {
  const bodyText = normalizeText(await getBodyText(page));
  return extractResolvedAddressFromBodyText(bodyText);
}

function parseServiceStatus(text: string): AreaCheckResultStatus {
  if (/提供エリアです|ご利用いただけます|お申し込みいただけます/.test(text)) {
    return "AVAILABLE";
  }
  if (/提供しておりません|提供エリア外|ご利用いただけません|お申し込みいただけません|対象外/.test(text)) {
    return "UNAVAILABLE";
  }
  return "UNKNOWN";
}

function extractServiceResults(rawText: string): ServiceResult[] {
  const lines = rawText
    .split("\n")
    .map((l) => normalizeText(l))
    .filter(Boolean);

  const results: ServiceResult[] = [];
  const servicePattern = /^(1ギガ|10ギガ)\s*サービス$/;

  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(servicePattern);
    if (!match) continue;
    const serviceName = lines[i];
    for (let j = i + 1; j < Math.min(i + 4, lines.length); j++) {
      const status = parseServiceStatus(lines[j]);
      if (status !== "UNKNOWN") {
        results.push({ serviceName, status, statusText: lines[j] });
        break;
      }
    }
  }

  return results;
}

function parseResultFromText(rawText: string): AreaCheckResult | null {
  const bodyText = normalizeText(rawText);
  if (!bodyText) return null;

  const resultPhrases = [
    "提供エリアです",
    "提供エリア外",
    "提供しておりません",
    "ご利用いただけます",
    "ご利用いただけません",
    "お申し込みいただけます",
    "お申し込みいただけません",
  ];
  const looksLikeResult = resultPhrases.some((phrase) => bodyText.includes(phrase));
  if (!looksLikeResult) return null;

  const lines = rawText
    .split("\n")
    .map((line) => normalizeText(line))
    .filter(Boolean);

  const title =
    lines.find((line) => resultPhrases.some((phrase) => line.includes(phrase))) ??
    "エリア判定結果";

  const serviceResults = extractServiceResults(rawText);

  const overallStatus =
    serviceResults.length > 0
      ? serviceResults.every((sr) => sr.status === "AVAILABLE")
        ? "AVAILABLE"
        : serviceResults.every((sr) => sr.status === "UNAVAILABLE")
          ? "UNAVAILABLE"
          : "AVAILABLE"
      : mapResultStatus(bodyText);

  return {
    status: overallStatus,
    title,
    details: lines.slice(0, 12),
    serviceResults,
    sourceUrl: SOFTBANK_AREA_CHECK_URL,
  };
}

async function parseResult(page: any): Promise<AreaCheckResult | null> {
  return parseResultFromText(await getBodyText(page));
}

async function waitForCandidatesOrResult(
  page: any,
  maxAttempts = WAIT_CANDIDATE_ATTEMPTS,
  pollMs = WAIT_CANDIDATE_POLL_MS,
): Promise<void> {
  for (let i = 0; i < maxAttempts; i += 1) {
    const rawText = await getBodyText(page);
    const bodyText = normalizeText(rawText);
    if (parseResultFromText(rawText)) return;
    if (extractCandidatesFromBodyText(bodyText).length > 0) return;
    await page.waitForTimeout(pollMs);
  }
}

async function selectAddressAndContinue(page: any, candidateId: string): Promise<boolean> {
  const normalizedCandidate = normalizeText(candidateId);
  for (let attempt = 0; attempt < SELECT_ATTEMPTS; attempt += 1) {
    if (attempt > 0) await page.waitForTimeout(SELECT_RETRY_WAIT_MS);

    const domClicked = await page.evaluate((text: string) => {
      const normalize = (s: string) => s.replace(/\s+/g, " ").trim();
      const target = normalize(text);
      const container = document.querySelector(".internet-page-u96-app-box-rounded-corners");
      if (!container) return false;
      const buttons = container.querySelectorAll("button");
      for (const btn of Array.from(buttons)) {
        if (normalize(btn.textContent || "") === target) {
          btn.click();
          return true;
        }
      }
      return false;
    }, candidateId).catch(() => false);
    if (domClicked) {
      await page.waitForTimeout(SELECT_AFTER_CLICK_WAIT_MS);
      return true;
    }

    const target = page.getByText(candidateId, { exact: true }).first();
    if ((await target.count()) > 0 && (await target.isVisible().catch(() => false))) {
      try {
        await target.click({ timeout: IS_VERCEL ? 3000 : 2000 });
        await page.waitForTimeout(SELECT_AFTER_CLICK_WAIT_MS);
        return true;
      } catch { /* fall through */ }
    }

    const fuzzy = page.getByText(candidateId, { exact: false }).first();
    if ((await fuzzy.count()) > 0 && (await fuzzy.isVisible().catch(() => false))) {
      try {
        await fuzzy.click({ timeout: IS_VERCEL ? 3000 : 2000 });
        await page.waitForTimeout(SELECT_AFTER_CLICK_WAIT_MS);
        return true;
      } catch { /* fall through */ }
    }

    const clicked = await page.evaluate((text: string) => {
      const normalize = (s: string) => s.replace(/\s+/g, " ").trim();
      const normalizedText = normalize(text);
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      let bestEl: HTMLElement | null = null;
      let bestScore = 0;
      while ((node = walk.nextNode())) {
        const trimmed = normalize(node.textContent ?? "");
        if (!trimmed) continue;
        let score = 0;
        if (trimmed === normalizedText) score = 3;
        else if (trimmed.includes(normalizedText)) score = 2;
        if (score > bestScore) {
          const el = node.parentElement?.closest("button, a, [role='button'], li, label, span");
          if (el && el instanceof HTMLElement) { bestEl = el; bestScore = score; }
          else if (node.parentElement instanceof HTMLElement) { bestEl = node.parentElement; bestScore = score; }
        }
      }
      if (bestEl) { bestEl.click(); return true; }
      return false;
    }, normalizedCandidate);

    if (clicked) {
      await page.waitForTimeout(SELECT_AFTER_CLICK_WAIT_MS);
      return true;
    }
  }

  console.warn("[area-check] selectAddressAndContinue: could not click", candidateId);
  return false;
}

const BLOCKED_RESOURCE_TYPES = new Set(["image", "font", "media", "stylesheet"]);

async function setupPage(context: any) {
  const page = await context.newPage();
  page.setDefaultTimeout(PAGE_DEFAULT_TIMEOUT_MS);
  await page.route("**/*", (route: any) => {
    const type = route.request().resourceType();
    if (BLOCKED_RESOURCE_TYPES.has(type)) return route.abort();
    const url = route.request().url();
    if (url.includes("analytics") || url.includes("gtm") || url.includes("tracking")) return route.abort();
    return route.continue();
  });
  return page;
}

async function runWithBrowser<T>(fn: (page: any) => Promise<T>): Promise<T> {
  const browser = await getSharedBrowser();
  const context = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
  });
  const page = await setupPage(context);

  try {
    await page.goto(SOFTBANK_AREA_CHECK_URL, { waitUntil: "domcontentloaded", timeout: PAGE_NAV_TIMEOUT_MS });
    return await fn(page);
  } finally {
    await context.close();
  }
}

async function getSharedBrowser(): Promise<Browser> {
  if (!sharedBrowserPromise) {
    sharedBrowserPromise = (async () => {
      if (IS_VERCEL) {
        let execPath: string;
        try {
          const chromiumBinary = (await import("@sparticuz/chromium")).default as any;
          chromiumBinary.setHeadlessMode = true;
          chromiumBinary.setGraphicsMode = false;
          execPath = await chromiumBinary.executablePath();
          console.info("[area-check] chromium binary resolved:", execPath);

          const { chromium } = await import("playwright-core");
          return await chromium.launch({
            args: [
              ...chromiumBinary.args,
              "--disable-dev-shm-usage",
              "--disable-gpu",
              "--single-process",
            ],
            executablePath: execPath,
            headless: true,
          });
        } catch (launchErr: any) {
          console.error("[area-check] Vercel browser launch failed:", {
            message: launchErr?.message,
            stack: launchErr?.stack?.slice(0, 500),
          });
          throw launchErr;
        }
      }
      const { chromium } = await import("playwright-core");
      try {
        return await chromium.launch({ headless: true });
      } catch (defaultLaunchErr) {
        // Local/dev environments may not have Playwright-managed browser binaries.
        // Fall back to system-installed channels before failing hard.
        try {
          return await chromium.launch({ channel: "msedge", headless: true });
        } catch {
          try {
            return await chromium.launch({ channel: "chrome", headless: true });
          } catch {
            throw defaultLaunchErr;
          }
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

async function cleanupExpiredLiveRunnerSessions() {
  const now = Date.now();
  const expiredIds = Array.from(liveRunnerSessions.entries())
    .filter(([, session]) => now - session.updatedAt > LIVE_SESSION_TTL_MS)
    .map(([id]) => id);

  for (const sessionId of expiredIds) {
    const session = liveRunnerSessions.get(sessionId);
    liveRunnerSessions.delete(sessionId);
    if (session) {
      await session.context.close().catch(() => undefined);
    }
  }
}

export async function disposeLiveRunnerSession(sessionId: string) {
  const session = liveRunnerSessions.get(sessionId);
  liveRunnerSessions.delete(sessionId);
  if (!session) return;
  await session.context.close().catch(() => undefined);
}

async function searchOnce(
  service: AreaCheckService,
  housingType: AreaCheckHousingType,
  postalCode: string,
): Promise<SearchByPostalOutput> {
  return runWithBrowser(async (page) => {
    await chooseServiceAndHousing(page, service, housingType);
    await fillPostalAndSearch(page, postalCode);

    const rawBodyText = await getBodyText(page);
    const normalizedBody = normalizeText(rawBodyText);
    const candidates = extractCandidatesFromBodyText(normalizedBody);
    const immediateResult = parseResultFromText(rawBodyText) ?? undefined;
    const resolvedAddress = extractResolvedAddressFromBodyText(normalizedBody);
    const rawTextSnippet = normalizedBody.slice(0, 4000);
    const rawHtmlSnippet = (await page.content().catch(() => "")).slice(0, 12000);

    return { candidates, immediateResult, resolvedAddress, rawTextSnippet, rawHtmlSnippet };
  });
}

export async function searchAddressCandidates(
  service: AreaCheckService,
  housingType: AreaCheckHousingType,
  postalCode: string,
): Promise<SearchByPostalOutput> {
  try {
    const result = await searchOnce(service, housingType, postalCode);
    if (result.candidates.length > 0 || result.immediateResult) return result;
    throw new AreaCheckError("NO_ADDRESS_FOUND", "No address candidates were found");
  } catch (error) {
    if (error instanceof AreaCheckError) throw error;
    throw new AreaCheckError("UPSTREAM_TIMEOUT", "Upstream search timeout", { retryable: true });
  }
}

export async function searchAddressCandidatesLive(
  sessionId: string,
  service: AreaCheckService,
  housingType: AreaCheckHousingType,
  postalCode: string,
): Promise<SearchByPostalOutput> {
  await cleanupExpiredLiveRunnerSessions();
  await disposeLiveRunnerSession(sessionId);

  const browser = await getSharedBrowser();
  const context = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
  });
  const page = await setupPage(context);

  try {
    await page.goto(SOFTBANK_AREA_CHECK_URL, { waitUntil: "domcontentloaded", timeout: PAGE_NAV_TIMEOUT_MS });
    await chooseServiceAndHousing(page, service, housingType);
    await fillPostalAndSearch(page, postalCode);

    const { result: immediateResultRaw, candidates, resolvedAddress } = await waitForRealContent(
      page,
      null,
      null,
      IS_VERCEL ? 10 : 6,
    );
    const immediateResult = immediateResultRaw ?? undefined;
    const rawTextSnippet = normalizeText(await getBodyText(page)).slice(0, 4000);
    const rawHtmlSnippet = (await page.content().catch(() => "")).slice(0, 12000);

    if (immediateResult) {
      await context.close().catch(() => undefined);
    } else {
      liveRunnerSessions.set(sessionId, {
        context,
        page,
        service,
        housingType,
        postalCode,
        updatedAt: Date.now(),
      });
    }

    return { candidates, immediateResult, resolvedAddress, rawTextSnippet, rawHtmlSnippet };
  } catch (error) {
    await context.close().catch(() => undefined);
    if (error instanceof AreaCheckError) throw error;
    throw new AreaCheckError("UPSTREAM_TIMEOUT", "Upstream search timeout", { retryable: true });
  }
}

async function resolveResultOnce(
  service: AreaCheckService,
  housingType: AreaCheckHousingType,
  postalCode: string,
  candidatePath: string,
): Promise<ResolveByCandidateOutput> {
  return runWithBrowser(async (page) => {
    await chooseServiceAndHousing(page, service, housingType);
    await fillPostalAndSearch(page, postalCode);
    const pathTokens = candidatePath
      .split("|")
      .map((token) => token.trim())
      .filter(Boolean);

    await waitForCandidatesOrResult(page);

    for (const token of pathTokens) {
      const fpBefore = await getPageFingerprint(page);
      const candsBefore = await extractAddressCandidates(page);
      const candsBeforeFp = candidateFingerprint(candsBefore);
      const clicked = await selectAddressAndContinue(page, token);
      if (!clicked) {
        console.warn("[area-check] click failed for token:", token);
        await page.waitForTimeout(800);
      }
      let stepOutput = await waitForRealContent(
        page,
        fpBefore,
        candsBefore,
        POST_CLICK_WAIT_ITERATIONS,
      );
      const sameCandidates =
        !stepOutput.result &&
        stepOutput.candidates.length > 0 &&
        candidateFingerprint(stepOutput.candidates) === candsBeforeFp;
      if (sameCandidates) {
        console.warn("[area-check] no-op selection detected, retrying token:", token);
        await selectAddressAndContinue(page, token);
        stepOutput = await waitForRealContent(
          page,
          fpBefore,
          candsBefore,
          POST_CLICK_RETRY_ITERATIONS,
        );
      }
    }

    const rawBodyText = await getBodyText(page);
    const normalizedBody = normalizeText(rawBodyText);
    const result = parseResultFromText(rawBodyText);
    const nextCandidates = extractCandidatesFromBodyText(normalizedBody);
    const resolvedAddress = extractResolvedAddressFromBodyText(normalizedBody);
    const rawTextSnippet = normalizedBody.slice(0, 4000);
    const rawHtmlSnippet = (await page.content().catch(() => "")).slice(0, 12000);

    if (result) {
      return { result, resolvedAddress, rawTextSnippet, rawHtmlSnippet };
    }

    if (nextCandidates.length > 0) {
      return { nextCandidates, resolvedAddress, rawTextSnippet, rawHtmlSnippet };
    }

    console.warn(
      "[area-check] no result/candidates after navigation; returning UNKNOWN fallback.",
      rawTextSnippet.slice(0, 500),
    );
    return {
      result: buildUnknownResult(),
      resolvedAddress,
      rawTextSnippet,
      rawHtmlSnippet,
    };
  });
}

export async function resolveAddressResult(
  service: AreaCheckService,
  housingType: AreaCheckHousingType,
  postalCode: string,
  candidatePath: string,
) {
  try {
    return await resolveResultOnce(service, housingType, postalCode, candidatePath);
  } catch (error) {
    if (error instanceof AreaCheckError) throw error;
    throw new AreaCheckError("UPSTREAM_ERROR", "Unable to resolve result from upstream", {
      retryable: true,
    });
  }
}

async function getBodyText(page: any): Promise<string> {
  return await page
    .locator("body")
    .innerText({ timeout: IS_VERCEL ? 7000 : 4000 })
    .catch(() => "");
}

async function getFastFingerprint(page: any): Promise<string> {
  return page.evaluate(() => {
    const b = document.body;
    const mainEl = b.querySelector("main") || b;
    return mainEl.scrollHeight + ":" + mainEl.querySelectorAll("button,a,li").length;
  }).catch(() => "0:0");
}

async function getPageFingerprint(page: any): Promise<string> {
  return getFastFingerprint(page);
}

function candidateFingerprint(candidates: AddressCandidate[]): string {
  return candidates.map((c) => normalizeText(c.id)).join("|");
}

function isTransitionalCandidate(
  candidates: AddressCandidate[],
  resolvedAddress: string,
): boolean {
  if (candidates.length === 0 || !resolvedAddress) return false;
  const nr = normalizeText(resolvedAddress);
  if (candidates.length === 1) {
    const cand = normalizeText(candidates[0].id);
    if (cand === nr) return true;
    if (nr.endsWith(cand) || cand.endsWith(nr)) return true;
  }
  if (candidates.length <= 5) {
    const combined = normalizeText(candidates.map((c) => c.id).join(" "));
    if (combined === nr) return true;
    const joined = normalizeText(candidates.map((c) => c.id).join(""));
    if (joined === nr) return true;
  }
  return false;
}

async function waitForRealContent(
  page: any,
  bodyBefore: string | null,
  candidatesBefore: AddressCandidate[] | null,
  maxIterations = REAL_CONTENT_DEFAULT_ITERATIONS,
): Promise<{
  result: AreaCheckResult | null;
  candidates: AddressCandidate[];
  resolvedAddress: string;
}> {
  let bodyChanged = !bodyBefore;
  const prevFp = candidatesBefore ? candidatesBefore.map((c) => c.id).join("|") : null;
  let lastCandidates: AddressCandidate[] = [];
  let lastResolved = "";

  for (let i = 0; i < maxIterations; i++) {
    if (!bodyChanged) {
      const fp = await getFastFingerprint(page);
      if (fp === bodyBefore) {
        await page.waitForTimeout(REAL_CONTENT_POLL_MS);
        continue;
      }
      bodyChanged = true;
    }

    const domCandidates = await extractCandidatesFromDOM(page);
    if (domCandidates.length > 0) {
      const domFp = domCandidates.map((c) => c.id).join("|");
      if (prevFp !== null && domFp === prevFp) {
        await page.waitForTimeout(REAL_CONTENT_POLL_MS);
        continue;
      }
      const domResolved = await page.evaluate(() => {
        const el = document.querySelector(".internet-page-u96-app-address-info__address-detail");
        return el?.textContent?.trim() || "";
      }).catch(() => "");
      const normResolved = normalizeText(domResolved);

      if (isTransitionalCandidate(domCandidates, normResolved)) {
        await page.waitForTimeout(REAL_CONTENT_POLL_MS);
        continue;
      }

      lastCandidates = domCandidates;
      lastResolved = normResolved;
      break;
    }

    // Fall back to full body text for result detection or when DOM extraction fails
    const rawText = await getBodyText(page);
    const bodyText = normalizeText(rawText);

    const result = parseResultFromText(rawText);
    if (result) {
      return {
        result,
        candidates: [],
        resolvedAddress: extractResolvedAddressFromBodyText(bodyText),
      };
    }

    lastCandidates = extractCandidatesFromBodyText(bodyText);
    lastResolved = extractResolvedAddressFromBodyText(bodyText);

    const currFp = lastCandidates.map((c) => c.id).join("|");
    if (prevFp !== null && currFp === prevFp) {
      await page.waitForTimeout(REAL_CONTENT_POLL_MS);
      continue;
    }

    if (isTransitionalCandidate(lastCandidates, lastResolved)) {
      await page.waitForTimeout(REAL_CONTENT_POLL_MS);
      continue;
    }

    if (lastCandidates.length >= 1) break;

    await page.waitForTimeout(REAL_CONTENT_POLL_MS);
  }

  return { result: null, candidates: lastCandidates, resolvedAddress: lastResolved };
}

export async function resolveAddressResultLive(
  sessionId: string,
  candidateId: string,
): Promise<ResolveByCandidateOutput> {
  await cleanupExpiredLiveRunnerSessions();
  const live = liveRunnerSessions.get(sessionId);
  if (!live) {
    throw new AreaCheckError("UPSTREAM_CHANGED", "Live automation session was not found", {
      retryable: true,
    });
  }

  live.updatedAt = Date.now();

  const bodyBefore = await getPageFingerprint(live.page);
  const candidatesBefore = await extractAddressCandidates(live.page);

  // Check if page has already auto-advanced past this candidate
  const candidateStillPresent = candidatesBefore.some(
    (c) => normalizeText(c.id) === normalizeText(candidateId),
  );

  let result: AreaCheckResult | null = null;
  let nextCandidates: AddressCandidate[] = [];
  let resolvedAddress = "";

  if (!candidateStillPresent) {
    // SoftBank page auto-advanced; return current state without clicking
    const currentResult = await parseResult(live.page);
    if (currentResult) {
      result = currentResult;
      resolvedAddress = await extractResolvedAddress(live.page);
    } else {
      nextCandidates = candidatesBefore;
      resolvedAddress = await extractResolvedAddress(live.page);
    }
  } else {
    const clicked = await selectAddressAndContinue(live.page, candidateId);
    if (!clicked) {
      throw new AreaCheckError("UPSTREAM_CHANGED", "Failed to click selected address candidate", {
        retryable: true,
      });
    }

    ({ result, candidates: nextCandidates, resolvedAddress } = await waitForRealContent(
      live.page,
      bodyBefore,
      candidatesBefore,
      POST_CLICK_WAIT_ITERATIONS,
    ));
    const sameCandidates =
      !result &&
      nextCandidates.length > 0 &&
      candidateFingerprint(nextCandidates) === candidateFingerprint(candidatesBefore);
    if (sameCandidates) {
      console.warn("[area-check] live no-op selection detected, retrying candidate:", candidateId);
      await selectAddressAndContinue(live.page, candidateId);
      ({ result, candidates: nextCandidates, resolvedAddress } = await waitForRealContent(
        live.page,
        bodyBefore,
        candidatesBefore,
        POST_CLICK_RETRY_ITERATIONS,
      ));
    }

    if (!result && nextCandidates.length === 0) {
      await selectAddressAndContinue(live.page, candidateId);
      ({ result, candidates: nextCandidates, resolvedAddress } = await waitForRealContent(
        live.page,
        bodyBefore,
        candidatesBefore,
        POST_CLICK_WAIT_ITERATIONS,
      ));
    }
  }

  const rawTextSnippet = normalizeText(await getBodyText(live.page)).slice(0, 4000);
  const rawHtmlSnippet = (await live.page.content().catch(() => "")).slice(0, 12000);

  if (result) {
    await disposeLiveRunnerSession(sessionId);
    return { result, resolvedAddress, rawTextSnippet, rawHtmlSnippet };
  }

  if (nextCandidates.length > 0) {
    return { nextCandidates, resolvedAddress, rawTextSnippet, rawHtmlSnippet };
  }

  console.warn("[area-check] live resolve ended without parseable output; returning UNKNOWN fallback.");
  await disposeLiveRunnerSession(sessionId);
  return {
    result: buildUnknownResult(),
    resolvedAddress,
    rawTextSnippet,
    rawHtmlSnippet,
  };
}

export { SOFTBANK_AREA_CHECK_URL };
