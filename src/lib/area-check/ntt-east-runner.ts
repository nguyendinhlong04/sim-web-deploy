import { AreaCheckError } from "./errors";
import { normalizePostalCode, normalizeText } from "./normalizers";
import { FLETS_EAST_URL } from "./postal-router";
import type {
  AddressCandidate,
  AreaCheckResult,
  ServiceResult,
} from "./types";

const IS_VERCEL = !!process.env.VERCEL;
const PAGE_TIMEOUT = IS_VERCEL ? 20_000 : 15_000;
const POLL_MS = IS_VERCEL ? 350 : 250;
const MAX_POLLS = IS_VERCEL ? 50 : 60;

async function bodyText(page: any): Promise<string> {
  return page.locator("body").innerText({ timeout: 5000 }).catch(() => "");
}

async function extractCandidates(page: any): Promise<AddressCandidate[]> {
  const labels: string[] = await page
    .evaluate(() => {
      const skip = new Set(["再検索", "戻る", "次へ", "閉じる", "絞り込み", ""]);
      return Array.from(document.querySelectorAll("button"))
        .map((b) => (b.textContent || "").trim())
        .filter(
          (t) =>
            !skip.has(t) &&
            t.length >= 3 &&
            t.length <= 120 &&
            /[都道府県市区町村郡]/.test(t),
        );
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

async function extractStepCandidates(page: any): Promise<AddressCandidate[]> {
  const labels: string[] = await page
    .evaluate(() => {
      const skip = new Set([
        "再検索", "戻る", "次へ", "閉じる", "絞り込み", "",
        "プライバシーポリシー", "サイトマップ", "お問い合わせ",
        "ログイン", "新規登録", "トップ", "ヘルプ",
      ]);
      return Array.from(document.querySelectorAll("button"))
        .map((b) => (b.textContent || "").trim())
        .filter((t) => !skip.has(t) && t.length >= 1 && t.length <= 120 && !t.includes("該当"));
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

function parseFletsResult(raw: string, sourceUrl: string): AreaCheckResult | null {
  const norm = normalizeText(raw);
  const avail = /提供エリアです|ご利用いただけます|お申し込みいただけます/.test(norm);
  const unavail = /提供エリア外|ご利用いただけません|提供しておりません/.test(norm);
  const tbc = /詳しい状況確認が必要です/.test(norm);
  if (!avail && !unavail && !tbc) return null;

  const lines = raw.split("\n").map((l) => normalizeText(l)).filter(Boolean);

  const serviceResults: ServiceResult[] = [];
  const svcPatterns = [
    /フレッツ光ネクスト/,
    /フレッツ光クロス/,
    /フレッツ光ライト/,
    /1ギガ\s*サービス/,
    /10ギガ\s*サービス/,
  ];
  for (let i = 0; i < lines.length; i++) {
    for (const pat of svcPatterns) {
      if (!pat.test(lines[i])) continue;
      for (let j = i; j < Math.min(i + 4, lines.length); j++) {
        if (/提供エリアです|ご利用|お申し込み|○/.test(lines[j])) {
          serviceResults.push({ serviceName: lines[i], status: "AVAILABLE", statusText: lines[j] });
          break;
        }
        if (/提供エリア外|ご利用いただけません|提供しておりません|×/.test(lines[j])) {
          serviceResults.push({ serviceName: lines[i], status: "UNAVAILABLE", statusText: lines[j] });
          break;
        }
      }
      break;
    }
  }

  const status = unavail ? "UNAVAILABLE" : "AVAILABLE";
  const title =
    lines.find((l) => /提供エリア|状況確認が必要/.test(l)) ||
    (tbc ? "提供エリア（確認中）" : avail ? "提供エリアです" : "提供エリア外です");

  return { status, title, details: lines.slice(0, 12), serviceResults, sourceUrl };
}

function extractResolvedAddr(raw: string): string {
  const m = raw.match(/〒[\d\-－]+\s*(.+?)(?:\n|住居タイプ|番地|住所入力|$)/);
  return m ? normalizeText(m[1]) : "";
}

async function waitForCandidates(page: any): Promise<AddressCandidate[]> {
  for (let i = 0; i < MAX_POLLS; i++) {
    const c = await extractCandidates(page);
    if (c.length > 0) return c;
    await page.waitForTimeout(POLL_MS);
  }
  return [];
}

async function clickButton(page: any, label: string): Promise<boolean> {
  const normalizedLabel = label.replace(/\s+/g, " ").trim();

  const exactMatch = await page
    .evaluate((text: string) => {
      for (const btn of document.querySelectorAll("button")) {
        if ((btn.textContent || "").replace(/\s+/g, " ").trim() === text) {
          btn.click();
          return true;
        }
      }
      return false;
    }, normalizedLabel)
    .catch(() => false);
  if (exactMatch) return true;

  const partialMatch = await page
    .evaluate((text: string) => {
      for (const btn of document.querySelectorAll("button")) {
        const btnText = (btn.textContent || "").replace(/\s+/g, " ").trim();
        if (btnText.includes(text) || text.includes(btnText)) {
          btn.click();
          return true;
        }
      }
      return false;
    }, normalizedLabel)
    .catch(() => false);
  if (partialMatch) return true;

  try {
    const locator = page.getByRole("button", { name: normalizedLabel });
    if ((await locator.count()) > 0) {
      await locator.first().click();
      return true;
    }
  } catch { /* ignore */ }

  return false;
}

type StepOutput = {
  result?: AreaCheckResult;
  nextCandidates?: AddressCandidate[];
  needsBanchi?: boolean;
  rawTextSnippet: string;
  rawHtmlSnippet: string;
  resolvedAddress?: string;
};

// Event-driven wait: resolve as soon as the URL changes (a navigation),
// instead of a fixed sleep. Falls back to the deadline.
async function waitForNav(page: any, fromUrl: string, timeoutMs = 12000): Promise<string> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await page.waitForTimeout(150);
    const u: string = page.url();
    if (u !== fromUrl) {
      await page.waitForLoadState("domcontentloaded").catch(() => {});
      await page.waitForTimeout(120);
      return u;
    }
  }
  return page.url();
}

async function makeSnapshot(page: any): Promise<{ rawTextSnippet: string; rawHtmlSnippet: string; resolvedAddress: string }> {
  const raw = await bodyText(page);
  return {
    rawTextSnippet: normalizeText(raw).slice(0, 4000),
    rawHtmlSnippet: (await page.content().catch(() => "")).slice(0, 12000),
    resolvedAddress: extractResolvedAddr(raw),
  };
}

async function processUntilUserChoice(page: any): Promise<StepOutput> {
  for (let i = 0; i < 10; i++) {
    const url: string = page.url();
    console.info("[ntt-east] sub-step", i, url.split("/").pop());

    if (url.includes("ProvideResult")) {
      const raw = await bodyText(page);
      const result = parseFletsResult(raw, FLETS_EAST_URL);
      if (result) {
        return { result, ...(await makeSnapshot(page)) };
      }
    }

    // NTT East requires the user to TYPE the banchi/号 here. Stop the flow and
    // ask the frontend to collect it (do NOT guess "1" like the old code did).
    if (url.includes("InputAddressNum")) {
      return { needsBanchi: true, ...(await makeSnapshot(page)) };
    }

    if (
      url.includes("SelectAddressNum") ||
      url.includes("SelectBuild") ||
      url.includes("SelectBuildFloor")
    ) {
      const candidates = await extractStepCandidates(page);
      console.info("[ntt-east] candidates at", url.split("/").pop(), ":", candidates.length,
        candidates.slice(0, 6).map((c) => c.label));

      if (candidates.length === 1) {
        console.info("[ntt-east] single option, auto-click:", candidates[0].label);
        const u0: string = page.url();
        await clickButton(page, candidates[0].label);
        await waitForNav(page, u0);
        continue;
      }
      if (candidates.length > 0) {
        return { nextCandidates: candidates, ...(await makeSnapshot(page)) };
      }
    }

    await page.waitForTimeout(350);
  }

  return {
    result: {
      status: "UNKNOWN",
      title: "エリア判定結果を確認できませんでした",
      details: ["一時的に自動判定できません。公式ページでご確認ください。"],
      serviceResults: [],
      sourceUrl: FLETS_EAST_URL,
    },
    ...(await makeSnapshot(page)),
  };
}

// --------------- Public API ---------------

export async function searchEast(
  page: any,
  postalCode: string,
): Promise<{
  candidates: AddressCandidate[];
  rawTextSnippet: string;
  rawHtmlSnippet: string;
  immediateResult?: AreaCheckResult;
  resolvedAddress?: string;
}> {
  const p = normalizePostalCode(postalCode);
  console.info("[ntt-east] searchEast:", p);
  await page.goto(FLETS_EAST_URL, { waitUntil: "domcontentloaded", timeout: PAGE_TIMEOUT });
  await page.locator("#id_address_search_zip1").fill(p.slice(0, 3));
  await page.locator("#id_address_search_zip2").fill(p.slice(3, 7));
  await page.getByRole("button", { name: "再検索" }).click();

  const candidates = await waitForCandidates(page);
  console.info("[ntt-east] candidates:", candidates.length);

  const raw = await bodyText(page);
  const rawTextSnippet = normalizeText(raw).slice(0, 4000);
  const rawHtmlSnippet = (await page.content().catch(() => "")).slice(0, 12000);

  if (candidates.length === 0) {
    const immediateResult = parseFletsResult(raw, FLETS_EAST_URL) ?? undefined;
    if (immediateResult) {
      return { candidates: [], rawTextSnippet, rawHtmlSnippet, immediateResult, resolvedAddress: extractResolvedAddr(raw) };
    }
    throw new AreaCheckError("NO_ADDRESS_FOUND", "No address candidates found");
  }

  return { candidates, rawTextSnippet, rawHtmlSnippet };
}

export async function stepEast(
  page: any,
  candidateId: string,
): Promise<StepOutput> {
  console.info("[ntt-east] stepEast:", candidateId);

  const fromUrl: string = page.url();
  if (!(await clickButton(page, candidateId))) {
    throw new AreaCheckError("UPSTREAM_CHANGED", `Could not click: ${candidateId}`, { retryable: true });
  }
  await waitForNav(page, fromUrl);

  return processUntilUserChoice(page);
}

// NTT East InputAddressNum: type the banchi/号 the user entered, pick the
// dwelling type, then continue the flow. buildingType "1"=戸建て, "2"=集合住宅.
export async function stepEastBanchi(
  page: any,
  banchi: { num1: string; num2?: string; num3?: string },
  buildingType: "1" | "2",
): Promise<StepOutput> {
  console.info("[ntt-east] stepEastBanchi:", JSON.stringify(banchi), "buildType", buildingType);

  if (!page.url().includes("InputAddressNum")) {
    throw new AreaCheckError("UPSTREAM_CHANGED", "Not on banchi input page", { retryable: true });
  }

  const fill = async (id: string, val?: string) => {
    if (!val) return;
    const f = page.locator(id);
    if ((await f.count()) > 0) await f.fill(val).catch(() => {});
  };
  await fill("#id_banchi1to3manualAddressNum1", banchi.num1);
  await fill("#id_banchi1to3manualAddressNum2", banchi.num2);
  await fill("#id_banchi1to3manualAddressNum3", banchi.num3);

  await page.locator(`#id_buildType_${buildingType}`).click().catch(() => {});
  await page.waitForTimeout(200);

  const fromUrl: string = page.url();
  await page.getByRole("button", { name: "次へ" }).first().click().catch(() => {});
  await waitForNav(page, fromUrl);

  // "番地・号 not found" modal → proceed to manual selection
  const modalVisible = await page
    .getByText("該当する番地・号が見つかりませんでした")
    .isVisible()
    .catch(() => false);
  if (modalVisible) {
    const u2: string = page.url();
    await page.getByRole("button", { name: "次へ" }).last().click().catch(() => {});
    await waitForNav(page, u2);
  }

  return processUntilUserChoice(page);
}
