import { AreaCheckError } from "./errors";
import { normalizePostalCode, normalizeText } from "./normalizers";
import { FLETS_WEST_URL } from "./postal-router";
import type {
  AddressCandidate,
  AreaCheckHousingType,
  AreaCheckResult,
  ServiceResult,
} from "./types";

const PAGE_TIMEOUT = 20_000;
const POLL_MS = 800;
const MAX_POLLS = 30;

const RESULT_SOURCE_URL = "https://flets-w.com/cart/";

async function bodyText(page: any): Promise<string> {
  return page.locator("body").innerText({ timeout: 5000 }).catch(() => "");
}

async function gotoAndSearch(
  page: any,
  postalCode: string,
  retries = 2,
) {
  const p = normalizePostalCode(postalCode);

  const DIRECT_URL = "https://flets.ntt-west.co.jp/area/areaSearch";

  for (let attempt = 0; attempt <= retries; attempt++) {
    const targetUrl = attempt === 0 ? DIRECT_URL : FLETS_WEST_URL;
    await page.goto(targetUrl, {
      waitUntil: attempt === 0 ? "domcontentloaded" : "commit",
      timeout: PAGE_TIMEOUT,
    });

    if (attempt > 0) {
      for (let i = 0; i < 20; i++) {
        await page.waitForTimeout(500);
        const u: string = page.url();
        if (u.includes("/area/areaSearch")) break;
        if (u.includes("/cmn/busy")) break;
      }
    }

    const url: string = page.url();
    console.info("[ntt-west] settled URL:", url);

    if (url.includes("/cmn/busy")) {
      console.warn("[ntt-west] busy page detected, attempt", attempt);
      if (attempt < retries) {
        await page.waitForTimeout(3000 + attempt * 2000);
        continue;
      }
      throw new AreaCheckError("UPSTREAM_TIMEOUT", "NTT West is busy", {
        retryable: true,
      });
    }

    const input = page.locator("#id_tak_tx_ybk_yb");
    await input.waitFor({ state: "visible", timeout: 10000 });
    await input.fill(p);

    const searchBtn = page.locator("#id_tak_bt_ybk_jks");
    await searchBtn.waitFor({ state: "visible", timeout: 5000 });
    await searchBtn.click();
    await page.waitForTimeout(4000);

    const afterUrl: string = page.url();
    console.info("[ntt-west] URL after search:", afterUrl);
    if (afterUrl.includes("/cmn/busy")) {
      console.warn("[ntt-west] busy page after search, attempt", attempt);
      if (attempt < retries) {
        await page.waitForTimeout(3000 + attempt * 2000);
        continue;
      }
      throw new AreaCheckError("UPSTREAM_TIMEOUT", "NTT West is busy", {
        retryable: true,
      });
    }

    return;
  }
}

async function waitForAddressModal(page: any): Promise<AddressCandidate[]> {
  for (let i = 0; i < MAX_POLLS; i++) {
    const labels: string[] = await page
      .evaluate(() => {
        const openDialogs = document.querySelectorAll("dialog[open]");
        for (const d of openDialogs) {
          const links = Array.from(d.querySelectorAll("li a"))
            .map((a) => (a.textContent || "").trim())
            .filter(
              (t) =>
                t.length >= 3 &&
                t.length <= 120 &&
                /[都道府県市区町村郡]/.test(t),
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

async function autoClickThroughModals(page: any, maxSteps = 8) {
  for (let i = 0; i < maxSteps; i++) {
    await page.waitForTimeout(1500);
    const hasOpenDialog = await page
      .evaluate(() => document.querySelectorAll("dialog[open]").length > 0)
      .catch(() => false);
    if (!hasOpenDialog) return;

    const clicked = await clickDialogOption(page);
    console.info("[ntt-west] modal auto-click:", clicked);
    if (!clicked) return;
  }
}

function parseWestResult(raw: string): AreaCheckResult | null {
  const norm = normalizeText(raw);
  const avail = /提供可能|提供エリアです|ご利用いただけます/.test(norm);
  const unavail = /提供不可|エリア外|ご利用いただけません/.test(norm);
  if (!avail && !unavail) return null;

  const lines = raw.split("\n").map((l) => normalizeText(l)).filter(Boolean);
  const serviceResults: ServiceResult[] = [];
  const svcNames = [
    "フレッツ 光ネクスト",
    "フレッツ 光クロス",
    "フレッツ光ネクスト",
    "フレッツ光クロス",
    "フレッツ 光ライト",
    "フレッツ光ライト",
  ];

  for (let i = 0; i < lines.length; i++) {
    const match = svcNames.find((s) => lines[i].includes(s));
    if (!match) continue;

    let status: "AVAILABLE" | "UNAVAILABLE" | "UNKNOWN" = "UNKNOWN";
    let statusText = "";
    for (let j = i; j < Math.min(i + 5, lines.length); j++) {
      if (/提供可能|ご利用いただけます|○/.test(lines[j])) {
        status = "AVAILABLE";
        statusText = lines[j];
        break;
      }
      if (/提供不可|エリア外|ご利用いただけません|×/.test(lines[j])) {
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
    }
  }

  const overallStatus = serviceResults.some((s) => s.status === "AVAILABLE")
    ? "AVAILABLE"
    : "UNAVAILABLE";

  const title =
    lines.find((l) => /提供可能|エリア外|提供不可/.test(l)) ||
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

  const raw = await bodyText(page);
  const rawTextSnippet = normalizeText(raw).slice(0, 4000);
  const rawHtmlSnippet = (await page.content().catch(() => "")).slice(0, 12000);

  if (candidates.length === 0) {
    throw new AreaCheckError("NO_ADDRESS_FOUND", "No address candidates found");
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

  await page.waitForTimeout(1000);
  const confirmBtn = page.getByText("検索結果を確認");
  if ((await confirmBtn.count()) > 0) {
    await confirmBtn.click();
    console.info("[ntt-west] clicked 検索結果を確認");
  }

  for (let i = 0; i < 30; i++) {
    await page.waitForTimeout(1500);
    const url: string = page.url();
    if (url.includes("result") && !url.includes("Loading")) {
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
    }
    if (i > 20) break;
  }

  const raw = await bodyText(page);
  const result = parseWestResult(raw);
  const snippet = normalizeText(raw).slice(0, 4000);
  const html = (await page.content().catch(() => "")).slice(0, 12000);

  if (result) {
    return { result, resolvedAddress: extractResolvedAddr(raw), rawTextSnippet: snippet, rawHtmlSnippet: html };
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
