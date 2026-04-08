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
  retries = 5,
) {
  const p = normalizePostalCode(postalCode);

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) {
      console.info("[ntt-west] retry attempt", attempt);
      // NTT West tends to return /cmn/busy when requests are close together.
      // Use longer progressive backoff to recover from temporary anti-abuse state.
      await page.waitForTimeout(5000 + attempt * 5000);
    }

    await page.goto(FLETS_WEST_URL, {
      waitUntil: "domcontentloaded",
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
    // Give upstream scripts a brief settle window; submitting too early
    // often lands on /cmn/busy for valid inputs.
    await page.waitForTimeout(1500);
    await input.fill(p);
    await page.waitForTimeout(600);

    const searchBtn = page.locator("#id_tak_bt_ybk_jks");
    await searchBtn.waitFor({ state: "visible", timeout: 5000 });
    await searchBtn.click();
    console.info("[ntt-west] search clicked for", p);

    // Poll for dialog/result readiness; this page can be slow to hydrate.
    for (let i = 0; i < 40; i++) {
      await page.waitForTimeout(300);
      const u: string = page.url();
      if (isBusyUrl(u) && i < 10) {
        // Busy can flash briefly before scripts recover.
        continue;
      }
      const dialogCount = await page
        .evaluate(() => document.querySelectorAll("dialog[open] li a").length)
        .catch(() => 0);
      if (dialogCount > 0) return;
    }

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
      const candidates = labels
        .map((l) => normalizeText(l))
        .filter((l) => {
          if (!l || seen.has(l)) return false;
          seen.add(l);
          return true;
        })
        .map((l) => ({ id: l, label: l }));
      return candidates;
    }
    await page.waitForTimeout(POLL_MS);
  }
  return [];
}

async function currentDialogCandidates(page: any): Promise<AddressCandidate[]> {
  const labels: string[] = await page
    .evaluate(() => {
      const rankDialog = (id: string): number => {
        if (id === "addressSelectModal") return 10;
        if (id === "buildingNumber1SelectModal" || id === "DIALOG_ID01") return 20;
        if (id === "buildingNumber2SelectModal" || id === "DIALOG_ID02") return 30;
        if (id === "buildingNameSelectModal") return 40;
        // Room/floor selections should come after explicit building selection.
        if (id === "DIALOG_ID03" || id === "DIALOG_ID04") return 60;
        if (/^DIALOG_ID\d+$/.test(id)) return 70;
        return 90;
      };

      const openDialogs = document.querySelectorAll("dialog[open]");
      const dialogPoolRaw =
        openDialogs.length > 0
          ? Array.from(openDialogs)
          : Array.from(document.querySelectorAll("dialog"));
      const dialogPool = dialogPoolRaw.sort(
        (a, b) => rankDialog(a.id || "") - rankDialog(b.id || ""),
      );
      for (const d of dialogPool) {
        const links = Array.from(d.querySelectorAll("li a"))
          .map((a) => (a.textContent || "").trim())
          .filter((t) => t.length >= 1 && t.length <= 120 && !t.includes("該当"));
        if (links.length > 0) return links;
      }
      return [];
    })
    .catch(() => [] as string[]);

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

async function clickDialogOption(
  page: any,
  label?: string,
): Promise<string | null> {
  const clicked = await page
    .evaluate((matchLabel: string | undefined) => {
      const rankDialog = (id: string): number => {
        if (id === "addressSelectModal") return 10;
        if (id === "buildingNumber1SelectModal" || id === "DIALOG_ID01") return 20;
        if (id === "buildingNumber2SelectModal" || id === "DIALOG_ID02") return 30;
        if (id === "buildingNameSelectModal") return 40;
        if (id === "DIALOG_ID03" || id === "DIALOG_ID04") return 60;
        if (/^DIALOG_ID\d+$/.test(id)) return 70;
        return 90;
      };

      const openDialogs = document.querySelectorAll("dialog[open]");
      const dsRaw = openDialogs.length > 0
        ? Array.from(openDialogs)
        : Array.from(document.querySelectorAll("dialog"));
      const ds = dsRaw.sort(
        (a, b) => rankDialog(a.id || "") - rankDialog(b.id || ""),
      );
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
  return clicked;
}

async function clickDialogOptionWithWait(
  page: any,
  label: string,
  timeoutMs = 8000,
): Promise<string | null> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const clicked = await clickDialogOption(page, label);
    if (clicked) return clicked;
    await page.waitForTimeout(300);
  }
  return null;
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
  const lines = raw
    .split("\n")
    .map((l) => normalizeText(l))
    .filter(Boolean);
  const start = lines.findIndex((l) => /〒[\d\-－]+/.test(l));
  if (start < 0) return "";

  const parts: string[] = [];
  for (let i = start; i < Math.min(start + 8, lines.length); i++) {
    const line = lines[i].replace(/〒[\d\-－]+/, "").trim();
    if (!line) continue;
    if (/住所を訂正|審査|判定結果|提供エリア検索|サービス選択/.test(line)) break;
    parts.push(line);
  }
  return normalizeText(parts.join(" "));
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
  const raw = await bodyText(page);
  return {
    candidates,
    rawTextSnippet: normalizeText(raw).slice(0, 4000),
    rawHtmlSnippet: (await page.content().catch(() => "")).slice(0, 12000),
  };
}

export async function stepWest(
  page: any,
  candidateId: string,
): Promise<{
  result?: AreaCheckResult;
  nextCandidates?: AddressCandidate[];
  rawTextSnippet: string;
  rawHtmlSnippet: string;
  resolvedAddress?: string;
}> {
  console.info("[ntt-west] stepWest:", candidateId);

  const clicked = await clickDialogOptionWithWait(page, candidateId);
  if (!clicked) {
    throw new AreaCheckError("UPSTREAM_CHANGED", `Could not click: ${candidateId}`, { retryable: true });
  }
  await page.waitForTimeout(700);

  for (let i = 0; i < MAX_POLLS; i++) {
    const url: string = page.url();
    if (url.includes("/area/result")) {
      const body = await bodyText(page);
      const result = parseWestResult(body);
      if (result) {
        return {
          result,
          resolvedAddress: extractResolvedAddr(body),
          rawTextSnippet: normalizeText(body).slice(0, 4000),
          rawHtmlSnippet: (await page.content().catch(() => "")).slice(0, 12000),
        };
      }
    }

    const body = await bodyText(page);
    if (!isCommError(body)) {
      const result = parseWestResult(body);
      if (result) {
        return {
          result,
          resolvedAddress: extractResolvedAddr(body),
          rawTextSnippet: normalizeText(body).slice(0, 4000),
          rawHtmlSnippet: (await page.content().catch(() => "")).slice(0, 12000),
        };
      }
    }

    const confirmBtn = page.getByText("検索結果を確認");
    if ((await confirmBtn.count().catch(() => 0)) > 0) {
      await confirmBtn.first().click().catch(() => {});
      await page.waitForTimeout(600);
      continue;
    }

    const nextCandidates = await currentDialogCandidates(page);
    if (nextCandidates.length > 0) {
      if (nextCandidates.length === 1) {
        console.info("[ntt-west] single option, auto-click:", nextCandidates[0].label);
        await clickDialogOption(page, nextCandidates[0].label);
        await page.waitForTimeout(700);
        continue;
      }
      return {
        nextCandidates,
        resolvedAddress: extractResolvedAddr(body),
        rawTextSnippet: normalizeText(body).slice(0, 4000),
        rawHtmlSnippet: (await page.content().catch(() => "")).slice(0, 12000),
      };
    }

    await page.waitForTimeout(POLL_MS);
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
