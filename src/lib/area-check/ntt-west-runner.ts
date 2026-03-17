import { AreaCheckError } from "./errors";
import { normalizePostalCode, normalizeText } from "./normalizers";
import { FLETS_WEST_URL } from "./postal-router";
import type {
  AddressCandidate,
  AreaCheckHousingType,
  AreaCheckResult,
  ServiceResult,
} from "./types";

const PAGE_TIMEOUT = 25_000;
const POLL_MS = 800;
const MAX_POLLS = 30;

const RESULT_SOURCE_URL = "https://flets-w.com/cart/";

async function bodyText(page: any): Promise<string> {
  return page.locator("body").innerText({ timeout: 5000 }).catch(() => "");
}

function isCommError(text: string): boolean {
  return /通信エラー|通信障害/.test(text);
}

function isBusyUrl(url: string): boolean {
  return url.includes("/cmn/busy");
}

async function gotoAndSearch(
  page: any,
  postalCode: string,
  retries = 3,
) {
  const p = normalizePostalCode(postalCode);

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) {
      console.info("[ntt-west] retry attempt", attempt);
      await page.waitForTimeout(3000 + attempt * 3000);
    }

    await page.goto(FLETS_WEST_URL, {
      waitUntil: "commit",
      timeout: PAGE_TIMEOUT,
    });

    for (let i = 0; i < 25; i++) {
      await page.waitForTimeout(500);
      const u: string = page.url();
      if (u.includes("/area/areaSearch")) break;
      if (isBusyUrl(u)) break;
    }

    const url: string = page.url();
    console.info("[ntt-west] settled URL:", url);

    if (isBusyUrl(url)) {
      console.warn("[ntt-west] busy page detected, attempt", attempt);
      if (attempt < retries) continue;
      throw new AreaCheckError("UPSTREAM_TIMEOUT", "NTT West is busy", {
        retryable: true,
      });
    }

    const pageBody = await bodyText(page);
    if (isCommError(pageBody)) {
      console.warn("[ntt-west] comm error on load, attempt", attempt);
      if (attempt < retries) continue;
      throw new AreaCheckError("UPSTREAM_TIMEOUT", "NTT West communication error", {
        retryable: true,
      });
    }

    const input = page.locator("#id_tak_tx_ybk_yb");
    await input.waitFor({ state: "visible", timeout: 10000 });
    await input.fill(p);

    const searchBtn = page.locator("#id_tak_bt_ybk_jks");
    await searchBtn.waitFor({ state: "visible", timeout: 5000 });
    await searchBtn.click();
    console.info("[ntt-west] search clicked for", p);

    // Wait for the search to process (button goes disabled then result appears)
    await page.waitForTimeout(3000);

    const afterUrl: string = page.url();
    console.info("[ntt-west] URL after search:", afterUrl);

    if (isBusyUrl(afterUrl)) {
      console.warn("[ntt-west] busy page after search, attempt", attempt);
      if (attempt < retries) continue;
      throw new AreaCheckError("UPSTREAM_TIMEOUT", "NTT West is busy", {
        retryable: true,
      });
    }

    const afterBody = await bodyText(page);
    if (isCommError(afterBody)) {
      console.warn("[ntt-west] comm error after search, attempt", attempt);
      if (attempt < retries) continue;
      throw new AreaCheckError("UPSTREAM_TIMEOUT", "NTT West communication error", {
        retryable: true,
      });
    }

    return;
  }
}

async function waitForAddressModal(page: any): Promise<AddressCandidate[]> {
  for (let i = 0; i < MAX_POLLS; i++) {
    // Early exit on error
    if (i % 5 === 4) {
      const body = await bodyText(page);
      if (isCommError(body)) {
        console.warn("[ntt-west] comm error during modal wait");
        return [];
      }
    }

    const labels: string[] = await page
      .evaluate(() => {
        const openDialogs = document.querySelectorAll("dialog[open]");
        for (const d of openDialogs) {
          const links = Array.from(d.querySelectorAll("li a"))
            .map((a) => (a.textContent || "").trim())
            .filter(
              (t) =>
                t.length >= 2 &&
                t.length <= 120 &&
                !t.includes("該当"),
            );
          if (links.length > 0) return links;
        }
        return [];
      })
      .catch(() => [] as string[]);

    if (labels.length > 0) {
      const seen = new Set<string>();
      return labels
        .map((l) => normalizeText(l))
        .filter((l) => {
          if (!l || seen.has(l)) return false;
          seen.add(l);
          return true;
        })
        .map((l) => ({ id: l, label: l }));
    }
    await page.waitForTimeout(POLL_MS);
  }
  return [];
}

async function clickDialogOption(
  page: any,
  label?: string,
): Promise<string | null> {
  return page
    .evaluate((matchLabel: string | undefined) => {
      const ds = document.querySelectorAll("dialog[open]");
      for (const d of ds) {
        const links = d.querySelectorAll("li a");
        if (matchLabel) {
          const norm = (s: string) => s.replace(/\s+/g, " ").trim();
          const target = norm(matchLabel);
          for (const a of links) {
            const t = norm(a.textContent || "");
            if (t === target) {
              (a as HTMLElement).click();
              return t;
            }
          }
          for (const a of links) {
            const t = norm(a.textContent || "");
            if (t.includes(target) || target.includes(t)) {
              (a as HTMLElement).click();
              return t;
            }
          }
        }
        for (const a of links) {
          const t = (a.textContent || "").trim();
          if (
            t &&
            !t.includes("該当") &&
            !t.includes("戻る") &&
            t.length >= 1
          ) {
            (a as HTMLElement).click();
            return t;
          }
        }
      }
      return null;
    }, label)
    .catch(() => null);
}

async function autoClickThroughModals(page: any, maxSteps = 10) {
  for (let i = 0; i < maxSteps; i++) {
    await page.waitForTimeout(1500);

    const hasOpenDialog = await page
      .evaluate(() => document.querySelectorAll("dialog[open]").length > 0)
      .catch(() => false);
    if (!hasOpenDialog) return;

    const clicked = await clickDialogOption(page);
    console.info("[ntt-west] modal auto-click step", i, ":", clicked);
    if (!clicked) return;
  }
}

function parseWestResult(raw: string): AreaCheckResult | null {
  const norm = normalizeText(raw);

  const avail =
    /提供可能|提供エリアです|ご利用いただけます|お申し込みいただけます/.test(norm);
  const unavail =
    /提供不可|エリア外|ご利用いただけません|提供しておりません/.test(norm);
  const hasServiceTable = /フレッツ\s*光/.test(norm) && /[○×]/.test(norm);
  const hasJudgment = /判定結果|サービス提供判定/.test(norm);

  if (!avail && !unavail && !hasServiceTable && !hasJudgment) return null;

  const lines = raw
    .split("\n")
    .map((l) => normalizeText(l))
    .filter(Boolean);
  const serviceResults: ServiceResult[] = [];
  const svcPatterns = [
    "フレッツ 光ネクスト",
    "フレッツ 光クロス",
    "フレッツ光ネクスト",
    "フレッツ光クロス",
    "フレッツ 光ライト",
    "フレッツ光ライト",
    "フレッツ 光",
  ];

  for (let i = 0; i < lines.length; i++) {
    const match = svcPatterns.find((s) => lines[i].includes(s));
    if (!match) continue;

    let status: "AVAILABLE" | "UNAVAILABLE" | "UNKNOWN" = "UNKNOWN";
    let statusText = "";
    for (let j = i; j < Math.min(i + 5, lines.length); j++) {
      if (/提供可能|ご利用いただけます|○|お申し込み/.test(lines[j])) {
        status = "AVAILABLE";
        statusText = lines[j];
        break;
      }
      if (/提供不可|エリア外|ご利用いただけません|×|提供しておりません/.test(lines[j])) {
        status = "UNAVAILABLE";
        statusText = lines[j];
        break;
      }
    }

    if (status !== "UNKNOWN") {
      serviceResults.push({
        serviceName: lines[i],
        status,
        statusText: statusText || lines[i],
      });
    } else if (avail) {
      serviceResults.push({
        serviceName: lines[i],
        status: "AVAILABLE",
        statusText: "提供可能",
      });
    }
  }

  const overallStatus = unavail && !avail
    ? "UNAVAILABLE"
    : serviceResults.some((s) => s.status === "AVAILABLE")
      ? "AVAILABLE"
      : avail
        ? "AVAILABLE"
        : "UNAVAILABLE";

  const title =
    lines.find((l) => /提供可能|エリア外|提供不可|判定結果/.test(l)) ||
    (overallStatus === "AVAILABLE" ? "提供可能" : "提供エリア外");

  return {
    status: overallStatus,
    title,
    details: lines.slice(0, 12),
    serviceResults,
    sourceUrl: RESULT_SOURCE_URL,
  };
}

function extractResolvedAddr(raw: string): string {
  const m = raw.match(/〒[\d\-－]+\s*(.+?)(?:\n|住所を訂正|審査|$)/);
  return m ? normalizeText(m[1]) : "";
}

async function checkForResult(page: any): Promise<AreaCheckResult | null> {
  const body = await bodyText(page);
  if (isCommError(body)) return null;
  return parseWestResult(body);
}

// Single-session search+resolve (avoids double-search rate limiting)
export async function searchAndResolveWest(
  page: any,
  postalCode: string,
  candidateLabel: string,
  _housingType: AreaCheckHousingType,
): Promise<{
  result?: AreaCheckResult;
  nextCandidates?: AddressCandidate[];
  rawTextSnippet: string;
  rawHtmlSnippet: string;
  resolvedAddress?: string;
}> {
  console.info("[ntt-west] searchAndResolveWest:", postalCode, candidateLabel);
  await gotoAndSearch(page, postalCode);

  // Wait for dialog with candidates
  const candidates = await waitForAddressModal(page);
  console.info("[ntt-west] single-session candidates:", candidates.length);

  if (candidates.length === 0) {
    throw new AreaCheckError("NO_ADDRESS_FOUND", "No address candidates in single-session resolve");
  }

  // Click the matching address
  const clicked = await clickDialogOption(page, candidateLabel);
  if (!clicked) {
    // Try clicking first option as fallback
    const fallbackClicked = await clickDialogOption(page);
    if (!fallbackClicked) {
      throw new AreaCheckError(
        "UPSTREAM_CHANGED",
        `Could not click address: ${candidateLabel}`,
        { retryable: true },
      );
    }
    console.info("[ntt-west] single-session clicked fallback:", fallbackClicked);
  } else {
    console.info("[ntt-west] single-session clicked:", clicked);
  }

  // Navigate through remaining modals
  await autoClickThroughModals(page);

  // Check for confirm button
  await page.waitForTimeout(1000);
  const confirmBtn = page.getByText("検索結果を確認");
  if ((await confirmBtn.count()) > 0) {
    await confirmBtn.click();
    console.info("[ntt-west] single-session clicked confirm");
  }

  // Wait for result
  for (let i = 0; i < 25; i++) {
    await page.waitForTimeout(1500);

    const body = await bodyText(page);
    if (isCommError(body)) break;

    const result = parseWestResult(body);
    if (result) {
      console.info("[ntt-west] single-session result found at iteration", i);
      return {
        result,
        resolvedAddress: extractResolvedAddr(body),
        rawTextSnippet: normalizeText(body).slice(0, 4000),
        rawHtmlSnippet: (await page.content().catch(() => "")).slice(0, 12000),
      };
    }

    // Check for late confirm button
    const lateCfm = page.getByText("検索結果を確認");
    if ((await lateCfm.count().catch(() => 0)) > 0) {
      await lateCfm.click().catch(() => {});
      await page.waitForTimeout(2000);
      continue;
    }

    // Check for remaining open dialogs
    const hasDialog = await page
      .evaluate(() => document.querySelectorAll("dialog[open] li a").length > 0)
      .catch(() => false);
    if (hasDialog) {
      await clickDialogOption(page);
      continue;
    }

    if (i > 15) break;
  }

  const raw = await bodyText(page);
  const result = parseWestResult(raw);
  if (result) {
    return {
      result,
      resolvedAddress: extractResolvedAddr(raw),
      rawTextSnippet: normalizeText(raw).slice(0, 4000),
      rawHtmlSnippet: (await page.content().catch(() => "")).slice(0, 12000),
    };
  }

  return {
    result: {
      status: "UNKNOWN",
      title: "エリア判定結果を確認できませんでした",
      details: ["一時的に自動判定できません。公式ページでご確認ください。"],
      serviceResults: [],
      sourceUrl: RESULT_SOURCE_URL,
    },
    resolvedAddress: extractResolvedAddr(raw),
    rawTextSnippet: normalizeText(raw).slice(0, 4000),
    rawHtmlSnippet: (await page.content().catch(() => "")).slice(0, 12000),
  };
}

// --------------- public API ---------------

export async function searchWest(
  page: any,
  postalCode: string,
): Promise<{
  candidates: AddressCandidate[];
  rawTextSnippet: string;
  rawHtmlSnippet: string;
  immediateResult?: AreaCheckResult;
  resolvedAddress?: string;
}> {
  console.info("[ntt-west] searchWest:", postalCode);
  await gotoAndSearch(page, postalCode);
  console.info("[ntt-west] page URL after search:", page.url());

  const dialogInfo = await page
    .evaluate(() => {
      const ds = document.querySelectorAll("dialog");
      return Array.from(ds).map((d) => ({
        id: d.id,
        open: d.hasAttribute("open"),
        links: d.querySelectorAll("li a").length,
      }));
    })
    .catch(() => []);
  console.info("[ntt-west] dialogs:", JSON.stringify(dialogInfo));

  const candidates = await waitForAddressModal(page);
  console.info("[ntt-west] candidates:", candidates.length);

  if (candidates.length === 0) {
    const raw = await bodyText(page);
    const immediateResult = parseWestResult(raw) ?? undefined;
    if (immediateResult) {
      return {
        candidates: [],
        rawTextSnippet: normalizeText(raw).slice(0, 4000),
        rawHtmlSnippet: (await page.content().catch(() => "")).slice(0, 12000),
        immediateResult,
        resolvedAddress: extractResolvedAddr(raw),
      };
    }
    throw new AreaCheckError("NO_ADDRESS_FOUND", "No address candidates found");
  }

  // Auto-resolve: click first candidate and try to get result in same session
  // This avoids the rate-limiting issue when making a separate resolve request
  console.info("[ntt-west] auto-resolving first candidate in same session");
  const clicked = await clickDialogOption(page);
  if (clicked) {
    console.info("[ntt-west] auto-clicked:", clicked);
    await autoClickThroughModals(page);

    await page.waitForTimeout(1000);
    const confirmBtn = page.getByText("検索結果を確認");
    if ((await confirmBtn.count()) > 0) {
      await confirmBtn.click();
      console.info("[ntt-west] clicked confirm button");
    }

    // Wait for result
    for (let i = 0; i < 20; i++) {
      await page.waitForTimeout(1500);
      const body = await bodyText(page);
      if (isCommError(body)) break;

      const result = parseWestResult(body);
      if (result) {
        console.info("[ntt-west] auto-resolve got result at iteration", i);
        return {
          candidates,
          rawTextSnippet: normalizeText(body).slice(0, 4000),
          rawHtmlSnippet: (await page.content().catch(() => "")).slice(0, 12000),
          immediateResult: result,
          resolvedAddress: extractResolvedAddr(body),
        };
      }

      // Check for remaining dialogs
      const hasDialog = await page
        .evaluate(() => document.querySelectorAll("dialog[open] li a").length > 0)
        .catch(() => false);
      if (hasDialog) {
        await clickDialogOption(page);
        continue;
      }

      // Check for late confirm button
      const lateCfm = page.getByText("検索結果を確認");
      if ((await lateCfm.count().catch(() => 0)) > 0) {
        await lateCfm.click().catch(() => {});
        await page.waitForTimeout(2000);
        continue;
      }

      if (i > 12) break;
    }
  }

  // If auto-resolve didn't produce a result, return candidates for user selection
  const raw = await bodyText(page);
  const rawTextSnippet = normalizeText(raw).slice(0, 4000);
  const rawHtmlSnippet = (await page.content().catch(() => "")).slice(0, 12000);

  const autoResult = parseWestResult(raw);
  if (autoResult) {
    return {
      candidates,
      rawTextSnippet,
      rawHtmlSnippet,
      immediateResult: autoResult,
      resolvedAddress: extractResolvedAddr(raw),
    };
  }

  return { candidates, rawTextSnippet, rawHtmlSnippet };
}

export async function resolveWest(
  page: any,
  postalCode: string,
  candidatePath: string,
  _housingType: AreaCheckHousingType,
): Promise<{
  result?: AreaCheckResult;
  nextCandidates?: AddressCandidate[];
  rawTextSnippet: string;
  rawHtmlSnippet: string;
  resolvedAddress?: string;
}> {
  console.info("[ntt-west] resolveWest:", postalCode, candidatePath);
  await gotoAndSearch(page, postalCode);
  await waitForAddressModal(page);

  const addressLabel = candidatePath.split("|")[0];
  const clicked = await clickDialogOption(page, addressLabel);
  if (!clicked) {
    throw new AreaCheckError(
      "UPSTREAM_CHANGED",
      `Could not click address: ${addressLabel}`,
      { retryable: true },
    );
  }
  console.info("[ntt-west] clicked address:", clicked);

  await autoClickThroughModals(page);

  // Check for "検索結果を確認" button
  await page.waitForTimeout(1000);
  const confirmBtn = page.getByText("検索結果を確認");
  if ((await confirmBtn.count()) > 0) {
    await confirmBtn.click();
    console.info("[ntt-west] clicked 検索結果を確認");
  }

  // Wait for result - check body text at EVERY iteration, not just URL
  for (let i = 0; i < 25; i++) {
    await page.waitForTimeout(1500);

    const body = await bodyText(page);

    // Check for communication error
    if (isCommError(body)) {
      console.warn("[ntt-west] comm error during result wait");
      break;
    }

    // Check for result in body text (regardless of URL)
    const result = parseWestResult(body);
    if (result) {
      console.info("[ntt-west] result found at iteration", i);
      return {
        result,
        resolvedAddress: extractResolvedAddr(body),
        rawTextSnippet: normalizeText(body).slice(0, 4000),
        rawHtmlSnippet: (await page.content().catch(() => "")).slice(0, 12000),
      };
    }

    // Also check for confirm button that might appear after modals
    const confirmBtnLate = page.getByText("検索結果を確認");
    if ((await confirmBtnLate.count().catch(() => 0)) > 0) {
      await confirmBtnLate.click().catch(() => {});
      console.info("[ntt-west] clicked late 検索結果を確認");
      await page.waitForTimeout(2000);
      continue;
    }

    // Check if there are still open dialogs to click through
    const hasOpenDialog = await page
      .evaluate(() => {
        const ds = document.querySelectorAll("dialog[open]");
        for (const d of ds) {
          const links = d.querySelectorAll("li a");
          if (links.length > 0) return true;
        }
        return false;
      })
      .catch(() => false);

    if (hasOpenDialog) {
      const autoClicked = await clickDialogOption(page);
      if (autoClicked) {
        console.info("[ntt-west] late modal auto-click:", autoClicked);
        continue;
      }
    }

    // If we've been waiting too long without any activity, break
    if (i > 15) {
      const url: string = page.url();
      console.info("[ntt-west] still waiting, URL:", url, "body length:", body.length);
      if (i > 20) break;
    }
  }

  const raw = await bodyText(page);
  const result = parseWestResult(raw);
  const snippet = normalizeText(raw).slice(0, 4000);
  const html = (await page.content().catch(() => "")).slice(0, 12000);

  console.info("[ntt-west] final body snippet:", snippet.slice(0, 200));

  if (result) {
    return {
      result,
      resolvedAddress: extractResolvedAddr(raw),
      rawTextSnippet: snippet,
      rawHtmlSnippet: html,
    };
  }

  return {
    result: {
      status: "UNKNOWN",
      title: "エリア判定結果を確認できませんでした",
      details: ["一時的に自動判定できません。公式ページでご確認ください。"],
      serviceResults: [],
      sourceUrl: RESULT_SOURCE_URL,
    },
    resolvedAddress: extractResolvedAddr(raw),
    rawTextSnippet: snippet,
    rawHtmlSnippet: html,
  };
}
