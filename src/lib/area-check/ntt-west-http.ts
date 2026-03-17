import { AreaCheckError } from "./errors";
import { normalizePostalCode, normalizeText } from "./normalizers";
import type {
  AddressCandidate,
  AreaCheckHousingType,
  AreaCheckResult,
  ServiceResult,
} from "./types";

const API_BASE = "https://flets.ntt-west.co.jp";
const ENTRY_URL = "https://flets.ntt-west.co.jp/area/areaSearch";
const RESULT_SOURCE_URL = "https://flets-w.com/cart/";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

interface WestSession {
  cookies: Record<string, string>;
  createdAt: number;
  lastSearchData?: AddressSearchResponse;
  lastPostal?: string;
}

let cachedSession: WestSession | null = null;
const SESSION_TTL_MS = 3 * 60 * 1000;

function parseCookies(headers: Headers): Record<string, string> {
  const cookies: Record<string, string> = {};
  const raw = headers.getSetCookie?.() ?? [];
  for (const sc of raw) {
    const [nameVal] = sc.split(";");
    const eqIdx = nameVal.indexOf("=");
    if (eqIdx > 0) {
      cookies[nameVal.slice(0, eqIdx).trim()] = nameVal.slice(eqIdx + 1).trim();
    }
  }
  return cookies;
}

function cookieHeader(cookies: Record<string, string>): string {
  return Object.entries(cookies)
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
}

async function establishSession(retries = 2): Promise<WestSession> {
  if (cachedSession && Date.now() - cachedSession.createdAt < SESSION_TTL_MS) {
    return cachedSession;
  }

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const cookies: Record<string, string> = {};

      // GET the entry page to establish session cookies (follow redirects manually)
      let currentUrl = ENTRY_URL;
      for (let i = 0; i < 5; i++) {
        const res = await fetch(currentUrl, {
          redirect: "manual",
          headers: { "user-agent": UA },
        });
        Object.assign(cookies, parseCookies(res.headers));

        if (res.status >= 300 && res.status < 400) {
          const loc = res.headers.get("location");
          if (loc) {
            currentUrl = loc.startsWith("http")
              ? loc
              : new URL(loc, currentUrl).href;
            continue;
          }
        }
        break;
      }

      // GET the main page content to establish full session
      const pageRes = await fetch(`${API_BASE}/area/areaSearch`, {
        headers: {
          "user-agent": UA,
          cookie: cookieHeader(cookies),
          referer: "https://flets-w.com/",
        },
      });
      Object.assign(cookies, parseCookies(pageRes.headers));

      // GET addressSerachInfo to fully initialize the session
      const infoRes = await fetch(`${API_BASE}/area/addressSerachInfo`, {
        headers: {
          "user-agent": UA,
          cookie: cookieHeader(cookies),
          "x-requested-with": "XMLHttpRequest",
          referer: `${API_BASE}/area/areaSearch`,
        },
      });
      Object.assign(cookies, parseCookies(infoRes.headers));

      const session: WestSession = { cookies, createdAt: Date.now() };
      cachedSession = session;
      return session;
    } catch (err) {
      console.warn("[ntt-west-http] session establish attempt", attempt, "failed:", (err as any)?.message);
      if (attempt >= retries) {
        throw new AreaCheckError("UPSTREAM_TIMEOUT", "Cannot establish NTT West session", { retryable: true });
      }
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
    }
  }
  throw new AreaCheckError("UPSTREAM_TIMEOUT", "Cannot establish NTT West session", { retryable: true });
}

interface AddressSearchResponse {
  hasError?: boolean;
  tranTo?: string;
  addressList?: Array<{
    addressName?: string;
    addressKana?: string;
    addressCd?: string;
    prefNm?: string;
    cityNm?: string;
    townNm?: string;
    // additional fields as needed
  }>;
  addressSelectParam?: any;
}

async function apiSearch(
  session: WestSession,
  postalCode: string,
): Promise<AddressSearchResponse> {
  const xsrfToken = session.cookies["XSRF-TOKEN"];
  const decoded = xsrfToken ? decodeURIComponent(xsrfToken) : "";

  const res = await fetch(`${API_BASE}/area/addressSearch`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "user-agent": UA,
      cookie: cookieHeader(session.cookies),
      "x-requested-with": "XMLHttpRequest",
      "x-xsrf-token": decoded,
      referer: `${API_BASE}/area/areaSearch`,
    },
    body: JSON.stringify({
      addressSearchParam: {
        searchMode: {},
        addressInfo: { postNo: postalCode },
      },
    }),
  });

  Object.assign(session.cookies, parseCookies(res.headers));

  if (!res.ok) {
    throw new AreaCheckError("UPSTREAM_ERROR", `NTT West API returned ${res.status}`, { retryable: true });
  }

  const data: AddressSearchResponse = await res.json();

  if (data.hasError) {
    if (data.tranTo?.includes("busy") || data.tranTo?.includes("sessionTimeout")) {
      cachedSession = null;
      throw new AreaCheckError("UPSTREAM_TIMEOUT", `NTT West: ${data.tranTo}`, { retryable: true });
    }
    throw new AreaCheckError("UPSTREAM_ERROR", `NTT West API error: ${JSON.stringify(data)}`, { retryable: true });
  }

  return data;
}

interface AddressSelectResponse {
  hasError?: boolean;
  tranTo?: string;
  addressList?: Array<{
    addressName?: string;
    addressCd?: string;
    [key: string]: any;
  }>;
  addressSelectParam?: any;
  resultInfo?: any;
  serviceList?: Array<{
    serviceNm?: string;
    serviceCd?: string;
    judgeResult?: string;
    judgeResultNm?: string;
    [key: string]: any;
  }>;
}

async function apiSelectAddress(
  session: WestSession,
  selectParam: any,
): Promise<AddressSelectResponse> {
  const xsrfToken = session.cookies["XSRF-TOKEN"];
  const decoded = xsrfToken ? decodeURIComponent(xsrfToken) : "";

  const res = await fetch(`${API_BASE}/area/addressSearch`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "user-agent": UA,
      cookie: cookieHeader(session.cookies),
      "x-requested-with": "XMLHttpRequest",
      "x-xsrf-token": decoded,
      referer: `${API_BASE}/area/areaSearch`,
    },
    body: JSON.stringify(selectParam),
  });

  Object.assign(session.cookies, parseCookies(res.headers));

  if (!res.ok) {
    throw new AreaCheckError("UPSTREAM_ERROR", `NTT West select API returned ${res.status}`, { retryable: true });
  }

  const data: AddressSelectResponse = await res.json();

  if (data.hasError) {
    if (data.tranTo?.includes("busy") || data.tranTo?.includes("sessionTimeout")) {
      cachedSession = null;
      throw new AreaCheckError("UPSTREAM_TIMEOUT", `NTT West: ${data.tranTo}`, { retryable: true });
    }
  }

  return data;
}

function buildCandidatesFromApi(data: AddressSearchResponse): AddressCandidate[] {
  if (!data.addressList || data.addressList.length === 0) return [];

  const seen = new Set<string>();
  return data.addressList
    .map((a) => {
      const label = normalizeText(
        [a.prefNm, a.cityNm, a.townNm, a.addressName]
          .filter(Boolean)
          .join(" "),
      );
      return {
        id: JSON.stringify({ addressCd: a.addressCd, addressName: a.addressName }),
        label: label || a.addressName || a.addressCd || "",
      };
    })
    .filter((c) => {
      if (!c.label || seen.has(c.label)) return false;
      seen.add(c.label);
      return true;
    });
}

function parseApiResult(data: AddressSelectResponse): AreaCheckResult | null {
  if (!data.serviceList || data.serviceList.length === 0) return null;

  const serviceResults: ServiceResult[] = [];
  let hasAvailable = false;
  let hasUnavailable = false;

  for (const svc of data.serviceList) {
    const name = svc.serviceNm || svc.serviceCd || "";
    const result = svc.judgeResult || "";
    const resultNm = svc.judgeResultNm || "";

    let status: "AVAILABLE" | "UNAVAILABLE" | "UNKNOWN" = "UNKNOWN";
    if (/提供可能|○|1/.test(result) || /提供可能|利用可能/.test(resultNm)) {
      status = "AVAILABLE";
      hasAvailable = true;
    } else if (/提供不可|×|0/.test(result) || /提供不可|エリア外/.test(resultNm)) {
      status = "UNAVAILABLE";
      hasUnavailable = true;
    }

    if (name) {
      serviceResults.push({
        serviceName: name,
        status,
        statusText: resultNm || result || "",
      });
    }
  }

  return {
    status: hasAvailable ? "AVAILABLE" : hasUnavailable ? "UNAVAILABLE" : "UNKNOWN",
    title: hasAvailable ? "提供可能" : hasUnavailable ? "提供エリア外" : "判定結果",
    details: serviceResults.map((s) => `${s.serviceName}: ${s.statusText}`),
    serviceResults,
    sourceUrl: RESULT_SOURCE_URL,
  };
}

// --------------- public API ---------------

export async function searchWestHttp(
  postalCode: string,
): Promise<{
  candidates: AddressCandidate[];
  rawTextSnippet: string;
  rawHtmlSnippet: string;
  immediateResult?: AreaCheckResult;
  resolvedAddress?: string;
}> {
  const postal = normalizePostalCode(postalCode);
  console.info("[ntt-west-http] searchWestHttp:", postal);

  let session: WestSession;
  try {
    session = await establishSession();
  } catch (err) {
    console.error("[ntt-west-http] session failed:", (err as any)?.message);
    throw err;
  }

  let data: AddressSearchResponse;
  try {
    data = await apiSearch(session, postal);
  } catch (err) {
    if ((err as any)?.code === "UPSTREAM_TIMEOUT") {
      console.info("[ntt-west-http] retrying with fresh session");
      cachedSession = null;
      session = await establishSession();
      data = await apiSearch(session, postal);
    } else {
      throw err;
    }
  }

  // Cache the search data so resolve can reuse without re-searching
  session.lastSearchData = data;
  session.lastPostal = postal;

  const rawJson = JSON.stringify(data);
  const rawTextSnippet = rawJson.slice(0, 4000);
  const rawHtmlSnippet = rawJson.slice(0, 12000);

  const candidates = buildCandidatesFromApi(data);
  console.info("[ntt-west-http] candidates:", candidates.length);

  if (candidates.length === 0) {
    throw new AreaCheckError("NO_ADDRESS_FOUND", "No address candidates found from NTT West API");
  }

  return { candidates, rawTextSnippet, rawHtmlSnippet };
}

export async function resolveWestHttp(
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
  const postal = normalizePostalCode(postalCode);
  console.info("[ntt-west-http] resolveWestHttp:", postal, candidatePath);

  let session: WestSession;
  try {
    session = await establishSession();
  } catch (err) {
    console.error("[ntt-west-http] session failed:", (err as any)?.message);
    throw err;
  }

  // Reuse cached search data if available for same postal code
  let searchData: AddressSearchResponse;
  if (session.lastSearchData && session.lastPostal === postal) {
    console.info("[ntt-west-http] reusing cached search data");
    searchData = session.lastSearchData;
  } else {
    try {
      searchData = await apiSearch(session, postal);
    } catch (err) {
      if ((err as any)?.code === "UPSTREAM_TIMEOUT") {
        cachedSession = null;
        session = await establishSession();
        searchData = await apiSearch(session, postal);
      } else {
        throw err;
      }
    }
  }

  if (!searchData.addressList || searchData.addressList.length === 0) {
    throw new AreaCheckError("NO_ADDRESS_FOUND", "No addresses found in resolve step");
  }

  // Find the matching address from the candidate path
  const addressLabel = candidatePath.split("|")[0];
  let targetAddress: any = null;

  // Try parsing the candidateId as JSON first (new format from buildCandidatesFromApi)
  try {
    const parsed = JSON.parse(addressLabel);
    if (parsed.addressCd) {
      targetAddress = searchData.addressList.find(
        (a) => a.addressCd === parsed.addressCd,
      );
    }
  } catch {
    // Not JSON, match by name
  }

  if (!targetAddress) {
    targetAddress = searchData.addressList.find(
      (a) => normalizeText([a.prefNm, a.cityNm, a.townNm, a.addressName].filter(Boolean).join(" ")) === addressLabel,
    );
  }

  if (!targetAddress) {
    targetAddress = searchData.addressList[0];
    console.info("[ntt-west-http] falling back to first address:", targetAddress?.addressName);
  }

  // Select the address - this depends on the API expecting a specific request format
  // For now, try the addressSelectParam from the search response
  const selectParam = searchData.addressSelectParam
    ? { ...searchData.addressSelectParam, selectedAddress: targetAddress }
    : {
        addressSearchParam: {
          searchMode: { addressSelectMode: true },
          addressInfo: {
            postNo: postal,
            addressCd: targetAddress.addressCd,
          },
        },
      };

  let selectData: AddressSelectResponse;
  try {
    selectData = await apiSelectAddress(session, selectParam);
  } catch (err) {
    if ((err as any)?.code === "UPSTREAM_TIMEOUT") {
      cachedSession = null;
      session = await establishSession();
      selectData = await apiSelectAddress(session, selectParam);
    } else {
      throw err;
    }
  }

  const rawJson = JSON.stringify(selectData);
  const rawTextSnippet = rawJson.slice(0, 4000);
  const rawHtmlSnippet = rawJson.slice(0, 12000);

  // Check for service results
  const result = parseApiResult(selectData);
  if (result) {
    return { result, rawTextSnippet, rawHtmlSnippet };
  }

  // Check for more address options
  if (selectData.addressList && selectData.addressList.length > 0) {
    const nextCandidates = selectData.addressList.map((a) => ({
      id: JSON.stringify({ addressCd: a.addressCd, addressName: a.addressName }),
      label: normalizeText(
        [a.prefNm, a.cityNm, a.townNm, a.addressName]
          .filter(Boolean)
          .join(" "),
      ) || a.addressName || "",
    }));

    return { nextCandidates, rawTextSnippet, rawHtmlSnippet };
  }

  return {
    result: {
      status: "UNKNOWN",
      title: "エリア判定結果を確認できませんでした",
      details: ["一時的に自動判定できません。公式ページでご確認ください。"],
      serviceResults: [],
      sourceUrl: RESULT_SOURCE_URL,
    },
    rawTextSnippet,
    rawHtmlSnippet,
  };
}
