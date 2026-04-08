import { AreaCheckError } from "./errors";
import { normalizePostalCode, normalizeText } from "./normalizers";
import { FLETS_EAST_URL } from "./postal-router";
import type {
  AddressCandidate,
  AreaCheckHousingType,
  AreaCheckResult,
  ServiceResult,
} from "./types";

const IS_VERCEL = !!process.env.VERCEL;
const PAGE_TIMEOUT = IS_VERCEL ? 20_000 : 15_000;
const POLL_MS = IS_VERCEL ? 800 : 500;
const MAX_POLLS = IS_VERCEL ? 25 : 20;

async function bodyText(page: any): Promise<string> {
  return page.locator("body").innerText({ timeout: 5000 }).catch(() => "");
}

async function fillPostalAndSearch(page: any, postalCode: string) {
  const p = normalizePostalCode(postalCode);
  await page.goto(FLETS_EAST_URL, {
    waitUntil: "domcontentloaded",
    timeout: PAGE_TIMEOUT,
  });
  await page.locator("#id_address_search_zip1").fill(p.slice(0, 3));
  await page.locator("#id_address_search_zip2").fill(p.slice(3, 7));
  await page.getByRole("button", { name: "再検索" }).click();
  await page.waitForTimeout(1500);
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

function isLikelyEastResultScreen(url: string, raw: string): boolean {
  if (url.includes("ProvideResult")) return true;
  const norm = normalizeText(raw);
  // Prevent false positives on intermediate selection screens.
  return /提供エリア判定結果|サービス提供判定/.test(norm) && /フレッツ光|1ギガ|10ギガ/.test(norm);
}

async function clickFirstNumButton(page: any): Promise<boolean> {
  return page
    .evaluate(() => {
      const skip = new Set(["戻る", "絞り込み", "次へ", "閉じる", ""]);
      for (const b of document.querySelectorAll("button")) {
        const t = (b.textContent || "").trim();
        if (!skip.has(t) && t.length <= 10 && /^[0-9０-９]+/.test(t)) {
          b.click();
          return true;
        }
      }
      return false;
    })
    .catch(() => false);
}

async function clickKochiraLink(page: any): Promise<boolean> {
  const link = page.locator("a").filter({ hasText: "こちら" }).last();
  if ((await link.count()) > 0) {
    await link.click().catch(() => {});
    return true;
  }
  return false;
}

// --------------- public API ---------------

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
  console.info("[ntt-east] searchEast:", postalCode);
  await fillPostalAndSearch(page, postalCode);
  const candidates = await waitForCandidates(page);
  console.info("[ntt-east] candidates:", candidates.length);

  const raw = await bodyText(page);
  const rawTextSnippet = normalizeText(raw).slice(0, 4000);
  const rawHtmlSnippet = (await page.content().catch(() => "")).slice(0, 12000);

  if (candidates.length === 0) {
    const immediateResult = parseFletsResult(raw, FLETS_EAST_URL) ?? undefined;
    if (immediateResult) {
      return {
        candidates: [],
        rawTextSnippet,
        rawHtmlSnippet,
        immediateResult,
        resolvedAddress: extractResolvedAddr(raw),
      };
    }
    throw new AreaCheckError("NO_ADDRESS_FOUND", "No address candidates found");
  }

  return { candidates, rawTextSnippet, rawHtmlSnippet };
}

export async function resolveEast(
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
  console.info("[ntt-east] resolveEast:", postalCode, candidatePath);
  await fillPostalAndSearch(page, postalCode);
  const foundCandidates = await waitForCandidates(page);
  console.info("[ntt-east] resolve found candidates:", foundCandidates.length);

  const pathParts = candidatePath
    .split("|")
    .map((p) => normalizeText(p))
    .filter(Boolean);
  const addressLabel = pathParts[0];
  let consumedPath = 1;

  // Wait a bit longer for Vercel's slower rendering
  await page.waitForTimeout(1000);

  if (!(await clickButton(page, addressLabel))) {
    const availableButtons: string[] = await page.evaluate(() => {
      return Array.from(document.querySelectorAll("button"))
        .map(b => (b.textContent || "").replace(/\s+/g, " ").trim())
        .filter(t => t.length >= 3 && t.length <= 120)
        .slice(0, 15);
    }).catch(() => [] as string[]);
    console.warn("[ntt-east] clickButton failed for:", addressLabel, "available:", JSON.stringify(availableButtons));

    if (foundCandidates.length > 0) {
      const firstLabel = foundCandidates[0].label;
      console.info("[ntt-east] falling back to first candidate:", firstLabel);
      if (!(await clickButton(page, firstLabel))) {
        // Last resort: try clicking any non-skip button
        const clickedAny = await page.evaluate(() => {
          const skip = new Set(["再検索", "戻る", "次へ", "閉じる", "絞り込み", ""]);
          for (const b of document.querySelectorAll("button")) {
            const t = (b.textContent || "").replace(/\s+/g, " ").trim();
            if (!skip.has(t) && t.length >= 3 && /[都道府県市区町村]/.test(t)) {
              b.click();
              return true;
            }
          }
          return false;
        }).catch(() => false);

        if (!clickedAny) {
          throw new AreaCheckError(
            "UPSTREAM_CHANGED",
            `Could not click address: ${addressLabel}`,
            { retryable: true },
          );
        }
      }
    } else {
      throw new AreaCheckError(
        "UPSTREAM_CHANGED",
        `Could not click address: ${addressLabel}`,
        { retryable: true },
      );
    }
  }
  await page.waitForTimeout(2000);

  for (let step = 0; step < 20; step++) {
    const url: string = page.url();
    console.info("[ntt-east] step", step, url.split("/").pop());
    if (url.includes("ProvideResult")) {
      const raw = await bodyText(page);
      const result = parseFletsResult(raw, FLETS_EAST_URL);
      if (result) {
        return {
          result,
          resolvedAddress: extractResolvedAddr(raw),
          rawTextSnippet: normalizeText(raw).slice(0, 4000),
          rawHtmlSnippet: (await page.content().catch(() => "")).slice(0, 12000),
        };
      }
    }

    if (url.includes("InputAddressNum")) {
      // Always enter a dummy value ("1") to trigger the SelectAddressNum flow
      // where the user can pick the correct number from the full list.
      // Entering the actual number directly can skip the sub-number selection
      // (e.g. entering "8" skips the choice between 8-1, 8-2, 8-6, etc.).
      const numField = page.locator("#id_banchi1to3manualAddressNum1");
      if ((await numField.count()) > 0) {
        await numField.fill("1");
      }
      // buildType_2 = 集合住宅 (apartment), buildType_1 = 戸建て (detached house)
      await page.locator("#id_buildType_2").click().catch(() => {});
      await page.waitForTimeout(300);
      await page.getByRole("button", { name: "次へ" }).first().click();
      await page.waitForTimeout(2000);

      const modalVisible = await page
        .getByText("該当する番地・号が見つかりませんでした")
        .isVisible()
        .catch(() => false);
      if (modalVisible) {
        await page.getByRole("button", { name: "次へ" }).last().click();
        await page.waitForTimeout(2000);
      }
      continue;
    }

    if (
      url.includes("SelectAddressNum") ||
      url.includes("SelectBuild") ||
      url.includes("SelectBuildFloor")
    ) {
      const stepCandidates = await extractStepCandidates(page);
      console.info("[ntt-east] step candidates at", url.split("/").pop(), ":", stepCandidates.length,
        stepCandidates.slice(0, 8).map((c) => c.label));
      if (stepCandidates.length > 0) {
        // Single option: auto-click without consuming a path part.
        if (stepCandidates.length === 1) {
          console.info("[ntt-east] single option, auto-click:", stepCandidates[0].label);
          if (await clickButton(page, stepCandidates[0].label)) {
            await page.waitForTimeout(1200);
            continue;
          }
        }
        // Multiple options: try to click the next path part if available.
        if (consumedPath < pathParts.length) {
          const target = pathParts[consumedPath];
          if (await clickButton(page, target)) {
            consumedPath += 1;
            await page.waitForTimeout(1200);
            continue;
          }
        }
        // Multiple options and no path match: return candidates for user to choose.
        return {
          nextCandidates: stepCandidates,
          resolvedAddress: extractResolvedAddr(await bodyText(page)),
          rawTextSnippet: normalizeText(await bodyText(page)).slice(0, 4000),
          rawHtmlSnippet: (await page.content().catch(() => "")).slice(0, 12000),
        };
      }

      const clickedLink = await clickKochiraLink(page);
      if (clickedLink) {
        await page.waitForTimeout(2000);
        continue;
      }
      const clickedNum = await clickFirstNumButton(page);
      if (clickedNum) {
        await page.waitForTimeout(2000);
        continue;
      }
    }

    const raw = await bodyText(page);
    const result = isLikelyEastResultScreen(url, raw)
      ? parseFletsResult(raw, FLETS_EAST_URL)
      : null;
    if (result) {
      return {
        result,
        resolvedAddress: extractResolvedAddr(raw),
        rawTextSnippet: normalizeText(raw).slice(0, 4000),
        rawHtmlSnippet: (await page.content().catch(() => "")).slice(0, 12000),
      };
    }

    await page.waitForTimeout(1000);
  }

  const raw = await bodyText(page);
  const result = isLikelyEastResultScreen(page.url(), raw)
    ? parseFletsResult(raw, FLETS_EAST_URL)
    : null;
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
      sourceUrl: FLETS_EAST_URL,
    },
    resolvedAddress: extractResolvedAddr(raw),
    rawTextSnippet: snippet,
    rawHtmlSnippet: html,
  };
}
