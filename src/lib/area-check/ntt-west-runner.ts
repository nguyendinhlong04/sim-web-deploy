import { AreaCheckError } from "./errors";
import { cacheGet, cacheSet, CACHE_TTL } from "./area-cache";
import { nodeFetch } from "./proxy-fetch";
import { normalizePostalCode, normalizeText } from "./normalizers";
import { FLETS_WEST_URL } from "./postal-router";
import type {
  AddressCandidate,
  AreaCheckResult,
  AreaCheckUpstream,
  ServiceResult,
} from "./types";

const BASE = "https://flets.ntt-west.co.jp";
const RESULT_SOURCE_URL = "https://flets-w.com/cart/";
const PAGE_TIMEOUT = 25_000;

// /area/searchResult rejects an incomplete addressSearchInput with /cmn/busy
// (this was NOT a rate-limit — verified: the candidate lists may be empty, but
// these flags must all be present, matching what the SPA sends).
const SEARCH_RESULT_INPUT = {
  addressList: [], addressNumber1List: [], addressNumber2List: [], addressNumber3List: [],
  buildingNameList: [], buildingNumber1List: [], buildingNumber2List: [],
  cityTownList: [], countryAliasList: [], chomeList: [],
  searchResultHiddenFlag: false, openPreSearchFlag: false, openPhonSearchFlag: false, openAddressListFlag: true,
  addressNumber1DisableFlag: true, addressNumber2DisableFlag: false, addressNumber3DisableFlag: false,
  bantiConfirmFlg: true, buildingConfirmFlg: true, preCode: "", isNotApplicable: false, logType: "",
};
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

/* ────────────────────────────────────────────────────────────────────────
 * NTT West is driven entirely through its JSON API
 * (flets.ntt-west.co.jp area endpoints). A real browser is used ONCE,
 * transiently, to solve the F5 bot-defense and obtain valid cookies (the REM/TS
 * cookies are not reproducible from plain fetch). After that the cookies + csrf
 * token are kept in a small serializable `upstream` blob and EVERY step is a
 * pure-node fetch — so any serverless instance can continue the flow given the
 * blob (carried in the encrypted state token).
 *
 * addrSearchMode: 0=postal → 4=chome → 5+7=banchi → 8=building → 9=room →
 * POST /area/searchResult → GET /area/result (rendered verdict).
 * ──────────────────────────────────────────────────────────────────────── */

type StepResult = {
  result?: AreaCheckResult;
  nextCandidates?: AddressCandidate[];
  rawTextSnippet: string;
  rawHtmlSnippet: string;
  resolvedAddress?: string;
};

const norm = (s: string) =>
  (s || "")
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/\s+/g, " ")
    .trim();

/* ── Result-text parsing ───────────────────────────────────────────────── */

function nearestVerdict(text: string, idx: number): AreaCheckResult["status"] {
  const w = text.slice(Math.max(0, idx - 40), idx);
  if (/提供可能|ご利用いただけます/.test(w)) return "AVAILABLE";
  if (/提供不可|エリア外|ご利用いただけません/.test(w)) return "UNAVAILABLE";
  return "UNKNOWN";
}

function parseWestResultText(raw: string): AreaCheckResult {
  const n = normalizeText(raw);
  const avail = /提供可能|ご利用いただけます/.test(n);
  const unavail = /提供エリア外|提供不可|ご利用いただけません/.test(n);

  const serviceResults: ServiceResult[] = [];
  for (const giga of ["10", "1"]) {
    const re = new RegExp(`${giga}\\s*ギガ[^0-9]{0,40}?([^\\s※0-9]{2,20}?(?:タイプ|隼))`, "g");
    let m: RegExpExecArray | null;
    while ((m = re.exec(n)) !== null) {
      const name = `${giga}ギガ ${m[1]}`.trim();
      if (serviceResults.some((s) => s.serviceName === name)) continue;
      const status = nearestVerdict(n, m.index);
      serviceResults.push({ serviceName: name, status, statusText: status === "AVAILABLE" ? "提供可能" : "提供エリア外" });
    }
  }

  const status: AreaCheckResult["status"] = avail ? "AVAILABLE" : unavail ? "UNAVAILABLE" : "UNKNOWN";
  const title = status === "AVAILABLE" ? "提供可能" : status === "UNAVAILABLE" ? "提供エリア外" : "判定結果をご確認ください";
  return { status, title, details: [n.slice(0, 400)], serviceResults, sourceUrl: RESULT_SOURCE_URL };
}

function extractResolvedFromText(raw: string): string {
  const m = normalizeText(raw).match(/判定した住所[^〒]*〒[\d-]+\s*([^©]+?)(?:住所を訂正|審査|$)/);
  return m ? normalizeText(m[1]).slice(0, 120) : "";
}

/* ── Pure-node HTTP client over the serializable upstream blob ──────────── */

function mergeSetCookie(cookieStr: string | undefined, res: Response): string {
  const sc = (res.headers as any).getSetCookie?.() ?? [];
  if (!sc.length) return cookieStr || "";
  const jar: Record<string, string> = {};
  for (const kv of (cookieStr || "").split("; ").filter(Boolean)) {
    const i = kv.indexOf("=");
    if (i > 0) jar[kv.slice(0, i)] = kv.slice(i + 1);
  }
  for (const c of sc) {
    const [nv] = c.split(";");
    const i = nv.indexOf("=");
    if (i > 0) jar[nv.slice(0, i).trim()] = nv.slice(i + 1).trim();
  }
  return Object.entries(jar).map(([k, v]) => `${k}=${v}`).join("; ");
}

function headers(up: AreaCheckUpstream, extra?: Record<string, string>) {
  return {
    "user-agent": UA,
    accept: "application/json, text/plain, */*",
    "accept-language": "ja,en-US;q=0.9,en;q=0.8",
    origin: BASE,
    referer: BASE + "/area/areaSearch",
    "x-requested-with": "XMLHttpRequest",
    cookie: up.cookies || "",
    ...extra,
  };
}

async function apiPost(up: AreaCheckUpstream, body: unknown): Promise<any> {
  const res = await nodeFetch(BASE + "/area/addressSearch", {
    method: "POST",
    headers: headers(up, { "content-type": "application/json", "x-csrf-token": up.csrf || "" }),
    body: JSON.stringify(body),
  }, up.proxyUrl);
  up.cookies = mergeSetCookie(up.cookies, res);
  const j = await res.json().catch(() => ({}));
  if (j && j.csrfToken) up.csrf = j.csrfToken;
  return j;
}

const infoLst = (j: any): any[] => j?.IfEachSctn?.ifEachSctn?.addressInfoLst || [];
const namesOf = (j: any): string[] => (j?.IfEachSctn?.ifEachSctn?.addrInfo?.addrInfoList || []).map((a: any) => a.addrInfoName);
const busyOf = (j: any): boolean => !!(j && j.hasError && /busy|sessionTimeout/.test(j.tranTo || ""));

function resolvedAddr(sel: Record<string, string>): string {
  const banchiGo = [sel.addressStr1, sel.addressStr2].filter(Boolean).join("-");
  return norm([sel.tdfk, sel.skgc, sel.ohaz, sel.chme, banchiGo, sel.buildingName1, sel.buildingName2, sel.buildingName3].filter(Boolean).join(" "));
}
function mergeAccom(sel: Record<string, string>, info: any) {
  if (!info) return;
  if (info.accomAreaCode) sel.accomAreaCode = info.accomAreaCode;
  if (info.accommodationBuildingCode) sel.accommodationBuildingCode = info.accommodationBuildingCode;
}

/* ── Bootstrap: one transient browser navigation to mint valid cookies ──── */

export async function bootstrapWest(page: any): Promise<{ cookies: string; csrf: string }> {
  await page.goto(FLETS_WEST_URL, { waitUntil: "domcontentloaded", timeout: PAGE_TIMEOUT });
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(300);
    const u: string = page.url();
    if (u.includes("/area/areaSearch")) break;
    if (u.includes("/cmn/busy")) throw new AreaCheckError("UPSTREAM_TIMEOUT", "NTT West is busy", { retryable: true });
  }
  const csrf: string = await page.evaluate(async (b: string) => {
    await fetch(b + "/area/addressSerachInfo", { headers: { "x-requested-with": "XMLHttpRequest" }, credentials: "include" }).then((r) => r.json()).catch(() => {});
    await fetch(b + "/area/im", { headers: { "x-requested-with": "XMLHttpRequest" }, credentials: "include" }).then((r) => r.json()).catch(() => {});
    const c = await fetch(b + "/area/consts", { headers: { "x-requested-with": "XMLHttpRequest" }, credentials: "include" }).then((r) => r.json()).catch(() => ({}));
    return (c && c.csrfToken) || "";
  }, BASE);
  const cookies: string = (await page.context().cookies()).map((c: any) => `${c.name}=${c.value}`).join("; ");
  if (!csrf || !cookies) throw new AreaCheckError("UPSTREAM_TIMEOUT", "West bootstrap failed", { retryable: true });
  return { cookies, csrf };
}

/* ── Pure-node search + drill-down ─────────────────────────────────────── */

export async function westSearch(up: AreaCheckUpstream, postalCode: string): Promise<{ candidates: AddressCandidate[] }> {
  const postal = normalizePostalCode(postalCode);
  const j = await apiPost(up, { addressSearchParam: { searchMode: { mode: "0", addrSearchMode: "0" }, addressInfo: { postNo: postal } } });
  if (busyOf(j)) throw new AreaCheckError("UPSTREAM_TIMEOUT", "NTT West is busy", { retryable: true });
  const chomeList = infoLst(j);
  if (!chomeList.length) throw new AreaCheckError("NO_ADDRESS_FOUND", "No address candidates found");
  up.chomeList = chomeList;
  up.sel = {};
  up.level = "chome";
  return { candidates: chomeList.map((c) => ({ id: c.addressCode, label: norm([c.tdfk, c.skgc, c.ohaz, c.chme].join(" ")) })) };
}

export async function westStep(up: AreaCheckUpstream, candidateId: string): Promise<StepResult> {
  const sel = (up.sel ?? (up.sel = {})) as Record<string, string>;
  const level = up.level || "chome";

  if (level === "chome") {
    const c = (up.chomeList || []).find((x) => x.addressCode === candidateId) || (up.chomeList || [])[0];
    if (!c) throw new AreaCheckError("UPSTREAM_CHANGED", "West chome not found", { retryable: true });
    Object.assign(sel, { postNo: c.postNo, addressCode: c.addressCode, tdfk: c.tdfk, skgc: c.skgc, ohaz: c.ohaz });
    // Town-level addresses (no 丁目) have an empty chme. The official site OMITS
    // the chme key entirely in that case; sending chme:"" is rejected (/cmn/busy).
    if (c.chme) sel.chme = c.chme;
    up.chomeList = []; // consumed — drop it so the state token stays small
    const j = await apiPost(up, { addressSearchParam: { searchMode: { mode: "0", addrSearchMode: "4" }, addressInfo: { ...sel } } });
    if (busyOf(j)) throw new AreaCheckError("UPSTREAM_TIMEOUT", "NTT West is busy", { retryable: true });
    return advanceBanchi(up, namesOf(j));
  }
  if (level === "banchi") return applyBanchi(up, candidateId);
  if (level === "go") return applyGo(up, candidateId);
  if (level === "building") return applyBuilding(up, candidateId);
  if (level === "room") return applyRoom(up, candidateId);
  if (level === "room3") return applyRoom3(up, candidateId);
  throw new AreaCheckError("UPSTREAM_CHANGED", `West bad level: ${level}`, { retryable: true });
}

function out(up: AreaCheckUpstream, candidates: AddressCandidate[]): StepResult {
  return {
    nextCandidates: candidates,
    resolvedAddress: resolvedAddr(up.sel || {}),
    rawTextSnippet: candidates.map((c) => c.label).join(" / ").slice(0, 4000),
    rawHtmlSnippet: "",
  };
}

async function advanceBanchi(up: AreaCheckUpstream, banchi: string[]): Promise<StepResult> {
  up.level = "banchi";
  if (banchi.length === 0) return finalize(up);
  if (banchi.length === 1) return applyBanchi(up, banchi[0]);
  return out(up, banchi.map((b) => ({ id: b, label: b })));
}

async function applyBanchi(up: AreaCheckUpstream, banti: string): Promise<StepResult> {
  const sel = up.sel as Record<string, string>;
  sel.addressStr1 = banti;
  delete sel.addressStr2;
  // mode5's response IS the 号 (go) list for this 番地, e.g. ["番地確定","1"] or
  // ["1","2","3"]. The old code discarded it and confirmed at 番地 level, which
  // mis-resolved every address that has a 号 (e.g. 87-1, 8-3). Surface it.
  const j5 = await apiPost(up, { addressSearchParam: { searchMode: { mode: "0", addrSearchMode: "5" }, addressInfo: { ...sel } } });
  if (busyOf(j5)) throw new AreaCheckError("UPSTREAM_TIMEOUT", "NTT West is busy", { retryable: true });
  const goAll = namesOf(j5);
  const goNumbers = goAll.filter((n) => /^[0-9０-９]/.test(n));
  if (goNumbers.length > 0) {
    up.level = "go";
    if (goAll.length === 1) return applyGo(up, goAll[0]);
    return out(up, goAll.map((g) => ({ id: g, label: g })));
  }
  return confirmBanchi(up); // 番地 has no 号 level
}

// "番地確定" means "confirm 番地, no 号"; a number is the 号 (addressStr2).
async function applyGo(up: AreaCheckUpstream, go: string): Promise<StepResult> {
  const sel = up.sel as Record<string, string>;
  if (go && go !== "番地確定") sel.addressStr2 = go;
  return confirmBanchi(up);
}

async function confirmBanchi(up: AreaCheckUpstream): Promise<StepResult> {
  const sel = up.sel as Record<string, string>;
  const j = await apiPost(up, { addressSearchParam: { searchMode: { mode: "0", addrSearchMode: "7" }, addressInfo: { ...sel, buildingType: "0", bantiConfirmFlg: true } } });
  if (busyOf(j)) throw new AreaCheckError("UPSTREAM_TIMEOUT", "NTT West is busy", { retryable: true });
  mergeAccom(sel, infoLst(j)[0]);
  const builds = namesOf(j);
  if (builds.length === 0) return finalize(up);
  up.level = "building";
  if (builds.length === 1) return applyBuilding(up, builds[0]);
  return out(up, builds.map((b) => ({ id: b, label: b })));
}

async function applyBuilding(up: AreaCheckUpstream, name: string): Promise<StepResult> {
  const sel = up.sel as Record<string, string>;
  sel.buildingName1 = name;
  delete sel.buildingName2;
  delete sel.buildingName3;
  const j = await apiPost(up, { addressSearchParam: { searchMode: { mode: "0", addrSearchMode: "8" }, addressInfo: { ...sel, buildingType: "0", bantiConfirmFlg: true } } });
  if (busyOf(j)) throw new AreaCheckError("UPSTREAM_TIMEOUT", "NTT West is busy", { retryable: true });
  mergeAccom(sel, infoLst(j)[0]);
  const rooms = namesOf(j);
  if (rooms.length === 0) return finalize(up);
  up.level = "room";
  if (rooms.length === 1) return applyRoom(up, rooms[0]);
  return out(up, rooms.map((r) => ({ id: r, label: r })));
}

async function applyRoom(up: AreaCheckUpstream, room: string): Promise<StepResult> {
  const sel = up.sel as Record<string, string>;
  sel.buildingName2 = room;
  delete sel.buildingName3;
  const j = await apiPost(up, { addressSearchParam: { searchMode: { mode: "0", addrSearchMode: "9" }, addressInfo: { ...sel, buildingType: "0", bantiConfirmFlg: true } } });
  if (busyOf(j)) throw new AreaCheckError("UPSTREAM_TIMEOUT", "NTT West is busy", { retryable: true });
  mergeAccom(sel, infoLst(j)[0]);
  // Some buildings have a 3rd level (e.g. building → 階/floor → 号/room): mode9's
  // response carries the next list. Drill it (buildingName3, mode10) before
  // finalizing — otherwise we'd confirm at the floor and resolve nothing.
  const more = namesOf(j);
  if (more.length === 0) return finalize(up);
  up.level = "room3";
  if (more.length === 1) return applyRoom3(up, more[0]);
  return out(up, more.map((r) => ({ id: r, label: r })));
}

async function applyRoom3(up: AreaCheckUpstream, name: string): Promise<StepResult> {
  const sel = up.sel as Record<string, string>;
  sel.buildingName3 = name;
  const j = await apiPost(up, { addressSearchParam: { searchMode: { mode: "0", addrSearchMode: "10" }, addressInfo: { ...sel, buildingType: "0", bantiConfirmFlg: true } } });
  if (busyOf(j)) throw new AreaCheckError("UPSTREAM_TIMEOUT", "NTT West is busy", { retryable: true });
  mergeAccom(sel, infoLst(j)[0]);
  return finalize(up);
}

async function finalize(up: AreaCheckUpstream): Promise<StepResult> {
  const sel = up.sel as Record<string, string>;
  up.level = "done";

  // Verdict cache: availability is building-level and very stable, so the
  // heaviest part of the flow (searchResult + the /area/result polls, ~10
  // requests) is skipped entirely on a repeat check of the same building.
  const addr = resolvedAddr(sel);
  const verdictKey = `west:verdict:v1:${sel.accommodationBuildingCode || addr}`;
  const cached = await cacheGet<AreaCheckResult>(verdictKey);
  if (cached) {
    return { result: cached, resolvedAddress: addr, rawTextSnippet: "(cached)", rawHtmlSnippet: "" };
  }

  const full = {
    postNo: sel.postNo, addressCode: sel.addressCode, tdfk: sel.tdfk, skgc: sel.skgc, ohaz: sel.ohaz,
    chme: sel.chme || "", addressStr1: sel.addressStr1 || "", addressStr2: sel.addressStr2 || "", addressStr3: "", buildingType: "0",
    buildingName1: sel.buildingName1 || "", buildingName2: sel.buildingName2 || "", buildingName3: sel.buildingName3 || "",
    contractorTelNo: "", buildingId: "", accomAreaCode: sel.accomAreaCode || "", accommodationBuildingCode: sel.accommodationBuildingCode || "",
    iruPicPattern: "", noApplicableFlag: "0", searchMode: "0",
  };
  const sleep = (m: number) => new Promise((r) => setTimeout(r, m));
  const readResult = async (): Promise<string> => {
    const r = await nodeFetch(BASE + "/area/result", { headers: headers(up) }, up.proxyUrl);
    up.cookies = mergeSetCookie(up.cookies, r);
    return (await r.text()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  };
  const ready = (t: string) => /提供可能|提供エリア外|エリア外|提供不可|ご利用いただけません/.test(t);

  let text = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const sr = await nodeFetch(BASE + "/area/searchResult", {
      method: "POST",
      headers: headers(up, { "content-type": "application/json", "x-csrf-token": up.csrf || "" }),
      body: JSON.stringify({ addressUserSelect: full, addressSearchConf: full, addressSearchInput: SEARCH_RESULT_INPUT }),
    }, up.proxyUrl);
    up.cookies = mergeSetCookie(up.cookies, sr);
    await sr.text().catch(() => "");
    const ol = await nodeFetch(BASE + "/area/result/openLoading", { headers: headers(up) }, up.proxyUrl);
    up.cookies = mergeSetCookie(up.cookies, ol);
    await ol.text().catch(() => "");
    for (let i = 0; i < 6; i++) {
      await sleep(1000);
      text = await readResult();
      if (ready(text)) break;
      if (/通信エラー/.test(text)) break;
    }
    if (ready(text)) break;
    await sleep(2500);
  }

  if (!ready(text)) throw new AreaCheckError("UPSTREAM_TIMEOUT", "NTT West is busy", { retryable: true });

  const result = parseWestResultText(text);
  await cacheSet(verdictKey, result, CACHE_TTL.VERDICT);
  return {
    result,
    resolvedAddress: extractResolvedFromText(text) || addr,
    rawTextSnippet: normalizeText(text).slice(0, 4000),
    rawHtmlSnippet: "",
  };
}
