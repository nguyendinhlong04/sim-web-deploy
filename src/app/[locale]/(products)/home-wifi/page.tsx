"use client";

import { FormEvent, type SVGProps, useMemo, useState } from "react";
import StructuredData from "@/components/seo/StructuredData";

/* ── Inline SVG icon components ───────────────────────────── */

function IconWifi(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M5 12.55a11 11 0 0 1 14.08 0" />
      <path d="M1.42 9a16 16 0 0 1 21.16 0" />
      <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
      <circle cx={12} cy={20} r={1} fill="currentColor" stroke="none" />
    </svg>
  );
}

function IconFiber(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx={12} cy={12} r={10} />
      <path d="M2 12h20" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}

function IconApartment(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x={4} y={2} width={16} height={20} rx={1} />
      <path d="M9 22V18h6v4" />
      <rect x={8} y={6} width={3} height={2.5} rx={0.5} />
      <rect x={13} y={6} width={3} height={2.5} rx={0.5} />
      <rect x={8} y={11} width={3} height={2.5} rx={0.5} />
      <rect x={13} y={11} width={3} height={2.5} rx={0.5} />
    </svg>
  );
}

function IconHouse(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
      <rect x={9} y={14} width={6} height={7} rx={0.5} />
    </svg>
  );
}

function IconMail(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x={2} y={4} width={20} height={16} rx={2} />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function IconMapPin(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx={12} cy={10} r={3} />
    </svg>
  );
}

function IconClipboard(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
      <rect x={9} y={3} width={6} height={4} rx={1} />
      <path d="m9 14 2 2 4-4" />
    </svg>
  );
}

function IconSettings(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx={12} cy={12} r={3} />
      <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
    </svg>
  );
}

const STEPS = [
  { num: 1, label: "サービス", Icon: IconSettings },
  { num: 2, label: "郵便番号", Icon: IconMail },
  { num: 3, label: "住所選択", Icon: IconMapPin },
  { num: 4, label: "判定結果", Icon: IconClipboard },
] as const;

type Service = "softbank_hikari" | "softbank_air";
type HousingType = "apartment" | "house";

type AddressCandidate = {
  id: string;
  label: string;
};

type FallbackPayload = {
  type: "OPEN_UPSTREAM" | "RETRY_LATER" | "CONTACT_SUPPORT";
  message: string;
  upstreamUrl: string;
};

type ServiceResultPayload = {
  serviceName: string;
  status: "AVAILABLE" | "UNAVAILABLE" | "UNKNOWN";
  statusText: string;
};

type ResultPayload = {
  status: "AVAILABLE" | "UNAVAILABLE" | "UNKNOWN";
  title: string;
  details: string[];
  serviceResults?: ServiceResultPayload[];
  sourceUrl: string;
};

type ApiErrorPayload = {
  errorCode: string;
  message: string;
  retryable: boolean;
  fallback?: FallbackPayload;
};

const SOURCE_URL = "https://www.softbank.jp/internet/special/area-check/?intref=sbhikaritop";

function normalizePostalCode(input: string) {
  return input.replace(/[^0-9]/g, "").slice(0, 7);
}

function formatPostalCode(input: string) {
  const raw = normalizePostalCode(input);
  if (raw.length <= 3) return raw;
  return `${raw.slice(0, 3)}-${raw.slice(3)}`;
}

function buildResultRows(
  result: ResultPayload,
): Array<{ label: string; text: string; status: "AVAILABLE" | "UNAVAILABLE" | "UNKNOWN" }> {
  if (result.serviceResults && result.serviceResults.length > 0) {
    return result.serviceResults.map((sr) => ({
      label: sr.serviceName,
      text: sr.statusText,
      status: sr.status,
    }));
  }

  const statusText =
    result.status === "AVAILABLE"
      ? "ご指定の住所は提供エリアです"
      : result.status === "UNAVAILABLE"
        ? "ご指定の住所は提供エリア外です"
        : "ご指定の住所の判定結果をご確認ください";

  return [
    { label: "1ギガ サービス", text: statusText, status: result.status },
    { label: "10ギガ サービス", text: statusText, status: result.status },
  ];
}

function formatSelectedTrailAddress(trail: string[]): string {
  const parts = trail.map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return "";

  let out = parts[0];
  const isNumberOnly = (s: string) => /^[0-9０-９]+$/.test(s);

  for (let i = 1; i < parts.length; i++) {
    const cur = parts[i];
    const prev = parts[i - 1];
    if (isNumberOnly(prev) && isNumberOnly(cur)) {
      out += `ー${cur}`;
    } else {
      out += ` ${cur}`;
    }
  }
  return out;
}

export default function HomeWifiPage() {
  const [service, setService] = useState<Service>("softbank_hikari");
  const [housingType, setHousingType] = useState<HousingType | "">("");
  const [postalCode, setPostalCode] = useState("");

  const [sessionId, setSessionId] = useState("");
  const [busy, setBusy] = useState(false);
  const [addressCandidates, setAddressCandidates] = useState<AddressCandidate[]>([]);
  const [selectedCandidateId, setSelectedCandidateId] = useState("");
  const [candidateKeyword, setCandidateKeyword] = useState("");
  const [selectedTrail, setSelectedTrail] = useState<string[]>([]);
  const [resolvedAddress, setResolvedAddress] = useState("");
  const [result, setResult] = useState<ResultPayload | null>(null);
  const [error, setError] = useState<ApiErrorPayload | null>(null);
  const [candidateHistory, setCandidateHistory] = useState<
    Array<{ candidates: AddressCandidate[]; resolvedAddress: string; trail: string[] }>
  >([]);
  const [needsBanchi, setNeedsBanchi] = useState(false);
  const [banchi, setBanchi] = useState({ num1: "", num2: "", num3: "" });
  // Encrypted session state carried client-side so the flow survives serverless
  // multi-instance (any instance can rehydrate from it). Updated on every step.
  const [stateToken, setStateToken] = useState("");
  const isApiError = (data: unknown): data is ApiErrorPayload =>
    Boolean(data && typeof data === "object" && "errorCode" in data);

  const canSearchPostal = useMemo(
    () => normalizePostalCode(postalCode).length === 7 && Boolean(sessionId),
    [postalCode, sessionId],
  );
  const currentStep = useMemo(() => {
    if (result) return 4;
    if (addressCandidates.length > 0 || needsBanchi) return 3;
    if (housingType) return 2;
    return 1;
  }, [result, addressCandidates, housingType, needsBanchi]);

  const filteredCandidates = useMemo(() => {
    const keyword = candidateKeyword.trim();
    if (!keyword) return addressCandidates;
    const toHalf = (s: string) =>
      s.replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0));
    const toFull = (s: string) =>
      s.replace(/[0-9]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 0xfee0));
    const normalizedKeyword = toHalf(keyword);
    const fullwidthKeyword = toFull(keyword);
    return addressCandidates.filter((candidate) => {
      const label = candidate.label;
      const labelHalf = toHalf(label);
      return (
        label.includes(keyword) ||
        label.includes(fullwidthKeyword) ||
        labelHalf.includes(normalizedKeyword)
      );
    });
  }, [addressCandidates, candidateKeyword]);

  async function handleSelectHousing(type: HousingType) {
    if (busy) return;
    setHousingType(type);

    setBusy(true);
    setError(null);
    setResult(null);
    setAddressCandidates([]);
    setSelectedCandidateId("");
    setCandidateKeyword("");
    setSelectedTrail([]);
    setResolvedAddress("");
    setSessionId("");
    setPostalCode("");
    setNeedsBanchi(false);
    setBanchi({ num1: "", num2: "", num3: "" });

    try {
      const res = await fetch("/api/area-check/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale: "ja",
          service,
          housingType: type,
        }),
      });

      const data = await res.json();
      if (!res.ok || isApiError(data)) {
        setError(data);
        return;
      }

      setSessionId(data.sessionId);
      setStateToken(data.stateToken ?? "");
    } catch {
      setError({
        errorCode: "INTERNAL_ERROR",
        message: "セッションの作成に失敗しました。",
        retryable: true,
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleSearchPostal(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSearchPostal || busy) return;

    setBusy(true);
    setError(null);
    setResult(null);
    setAddressCandidates([]);
    setSelectedCandidateId("");
    setCandidateKeyword("");
    setSelectedTrail([]);
    setResolvedAddress("");
    setCandidateHistory([]);
    setNeedsBanchi(false);
    setBanchi({ num1: "", num2: "", num3: "" });

    try {
      const res = await fetch("/api/area-check/step", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          stateToken,
          action: "SEARCH_BY_POSTAL",
          postalCode: normalizePostalCode(postalCode),
          service,
          housingType,
        }),
      });

      const data = await res.json();
      if (!res.ok || isApiError(data)) {
        setError(data);
        return;
      }
      if (data.stateToken) setStateToken(data.stateToken);

      if (data.resolvedAddress) {
        setResolvedAddress(data.resolvedAddress);
      }

      if (data.state === "ADDRESS_CANDIDATES_READY") {
        const candidates: AddressCandidate[] = data.addressCandidates ?? [];
        setAddressCandidates(candidates);
        setSelectedTrail([]);
        setCandidateKeyword("");
        return;
      }

      if (data.state === "RESULT_READY") {
        setResult(data.result);
      }
    } catch {
      setError({
        errorCode: "INTERNAL_ERROR",
        message: "住所検索に失敗しました。",
        retryable: true,
      });
    } finally {
      setBusy(false);
    }
  }

  async function selectCandidateStep(
    candidateId: string,
    trail: string[],
    candidates: AddressCandidate[],
  ): Promise<{
    ok: boolean;
    data?: Record<string, unknown>;
  }> {
    const res = await fetch("/api/area-check/step", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId,
        stateToken,
        action: "SELECT_ADDRESS_CANDIDATE",
        candidateId,
        service,
        housingType,
        postalCode: normalizePostalCode(postalCode),
        candidatePath: trail.join("|"),
        addressCandidates: candidates,
      }),
    });
    const data = await res.json();
    return { ok: res.ok && !isApiError(data), data };
  }

  function pushHistory() {
    setCandidateHistory((prev) => [
      ...prev,
      {
        candidates: addressCandidates,
        resolvedAddress,
        trail: selectedTrail,
      },
    ]);
  }

  async function handleResolveResult(candidateId?: string) {
    const chosen = candidateId ?? selectedCandidateId;
    if (!chosen || !sessionId || busy) return;

    setBusy(true);
    setError(null);
    setResult(null);
    setSelectedCandidateId(chosen);

    pushHistory();

    try {
      const { ok, data } = await selectCandidateStep(
        chosen,
        selectedTrail,
        addressCandidates,
      );
      if (!ok) {
        setError(data as unknown as ApiErrorPayload);
        setCandidateHistory((prev) => prev.slice(0, -1));
        return;
      }
      if (data?.stateToken) setStateToken(data.stateToken as string);

      if (data?.resolvedAddress) {
        setResolvedAddress(data.resolvedAddress as string);
      }

      if (data?.state === "BANCHI_INPUT_REQUIRED") {
        setSelectedTrail([...selectedTrail, chosen]);
        setAddressCandidates([]);
        setSelectedCandidateId("");
        setCandidateKeyword("");
        setNeedsBanchi(true);
        return;
      }

      if (data?.state === "ADDRESS_CANDIDATES_READY") {
        const nextTrail = [...selectedTrail, chosen];
        setSelectedTrail(nextTrail);
        const candidates = (data.addressCandidates ?? []) as AddressCandidate[];
        setAddressCandidates(candidates);
        setSelectedCandidateId("");
        setCandidateKeyword("");
        return;
      }

      if (data?.state === "RESULT_READY") {
        setSelectedTrail([...selectedTrail, chosen]);
        setResult(data.result as ResultPayload);
      }
    } catch {
      setError({
        errorCode: "INTERNAL_ERROR",
        message: "判定結果の取得に失敗しました。",
        retryable: true,
      });
      setCandidateHistory((prev) => prev.slice(0, -1));
    } finally {
      setBusy(false);
    }
  }

  async function handleGoBack() {
    if (candidateHistory.length === 0 || busy) return;

    setBusy(true);
    setError(null);
    setResult(null);

    const prev = candidateHistory[candidateHistory.length - 1];
    setCandidateHistory((h) => h.slice(0, -1));

    try {
      const res = await fetch("/api/area-check/step", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          stateToken,
          action: "GO_BACK",
          candidatePath: prev.trail.join("|"),
          addressCandidates: prev.candidates,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (data?.stateToken) setStateToken(data.stateToken);
    } catch {
      /* API sync is best-effort; frontend state is authoritative for back */
    }

    setAddressCandidates(prev.candidates);
    setResolvedAddress(prev.resolvedAddress);
    setSelectedTrail(prev.trail);
    setSelectedCandidateId("");
    setCandidateKeyword("");
    setBusy(false);
  }

  async function handleSubmitBanchi(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!sessionId || busy || !banchi.num1.trim()) return;

    setBusy(true);
    setError(null);

    try {
      const res = await fetch("/api/area-check/step", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          stateToken,
          action: "INPUT_ADDRESS_NUM",
          banchi: {
            num1: banchi.num1.trim(),
            num2: banchi.num2.trim() || undefined,
            num3: banchi.num3.trim() || undefined,
          },
          service,
          housingType,
        }),
      });

      const data = await res.json();
      if (!res.ok || isApiError(data)) {
        setError(data);
        return;
      }
      if (data.stateToken) setStateToken(data.stateToken);

      if (data.resolvedAddress) setResolvedAddress(data.resolvedAddress);
      setNeedsBanchi(false);

      if (data.state === "ADDRESS_CANDIDATES_READY") {
        setAddressCandidates(data.addressCandidates ?? []);
        setSelectedCandidateId("");
        setCandidateKeyword("");
        return;
      }

      if (data.state === "RESULT_READY") {
        setResult(data.result);
      }
    } catch {
      setError({
        errorCode: "INTERNAL_ERROR",
        message: "番地・号の送信に失敗しました。",
        retryable: true,
      });
    } finally {
      setBusy(false);
    }
  }

  function resetFlow() {
    setHousingType("");
    setSessionId("");
    setPostalCode("");
    setAddressCandidates([]);
    setSelectedCandidateId("");
    setCandidateKeyword("");
    setSelectedTrail([]);
    setResolvedAddress("");
    setResult(null);
    setError(null);
    setCandidateHistory([]);
    setNeedsBanchi(false);
    setBanchi({ num1: "", num2: "", num3: "" });
    setStateToken("");
    setBusy(false);
  }

  return (
    <section className="space-y-6">
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: "Home WiFi Area Check",
          description: "SoftBank flow based area check page",
        }}
      />

      <div className="relative overflow-hidden rounded-[30px] bg-[#0B0F1A] px-6 py-10 sm:px-12 sm:py-12">
        <div className="absolute -right-[60px] -top-[90px] h-[320px] w-[320px] rounded-full bg-[radial-gradient(circle,#6286ED_0%,transparent_68%)] opacity-[.36]" />
        <div className="absolute -bottom-[100px] -left-[50px] h-[260px] w-[260px] rounded-full bg-[radial-gradient(circle,#4F2FD0_0%,transparent_70%)] opacity-[.26]" />
        <div className="relative">
          <div className="inline-flex items-center gap-[7px] font-mono text-xs font-medium uppercase tracking-[.16em] text-[#87A3F1]">
            <IconWifi className="h-3.5 w-3.5" />
            Home WiFi
          </div>
          <h1 className="mt-4 text-balance text-[26px] font-semibold leading-[1.12] tracking-[-.03em] text-white sm:text-[36px]">SoftBank Air・SoftBank 光 提供エリア確認</h1>
          <p className="mt-3 max-w-[540px] text-[15px] leading-[1.6] text-[#AEB6C6] sm:text-[16px]">ご利用の住所を指定して提供エリアか確認できます。</p>
        </div>
      </div>

      <div className="rounded-[22px] border border-[#ECEEF2] bg-white p-5 md:p-8">
        {/* ── Step indicator with icons and connecting lines ── */}
        <nav className="mb-8">
          <ol className="flex items-start justify-between">
            {STEPS.map((step, idx) => {
              const done = currentStep > step.num;
              const active = currentStep === step.num;
              const future = currentStep < step.num;
              return (
                <li key={step.num} className="relative flex flex-1 flex-col items-center text-center">
                  {idx > 0 && (
                    <div
                      className={`absolute top-5 right-1/2 left-[-50%] h-0.5 ${
                        currentStep >= step.num ? "bg-accent" : "bg-line-soft"
                      }`}
                    />
                  )}
                  <div
                    className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors ${
                      done
                        ? "border-accent bg-accent text-white"
                        : active
                          ? "border-accent bg-accent/10 text-accent"
                          : "border-line-soft bg-white text-[#B3BAC6]"
                    }`}
                  >
                    {done ? (
                      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                        <path d="m5 13 4 4L19 7" />
                      </svg>
                    ) : (
                      <step.Icon className={`h-5 w-5 ${active ? "text-accent" : "text-[#B3BAC6]"}`} />
                    )}
                  </div>
                  <span
                    className={`mt-2 font-mono text-[11px] font-medium tracking-[.04em] ${
                      future ? "text-[#B3BAC6]" : "text-ink"
                    }`}
                  >
                    {step.label}
                  </span>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* ── Service selection with icons ── */}
        <p className="mb-3 text-sm font-semibold text-ink">サービスを選択してください</p>
        <div className="grid gap-3 md:grid-cols-2">
          <button
            type="button"
            onClick={() => setService("softbank_hikari")}
            className={`group flex items-center gap-4 rounded-[14px] border px-5 py-4 text-left transition ${
              service === "softbank_hikari"
                ? "border-accent bg-accent/5"
                : "border-[#ECEEF2] hover:border-accent/40"
            }`}
          >
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] ${
                service === "softbank_hikari"
                  ? "bg-accent text-white"
                  : "bg-line-soft text-ink-3 group-hover:bg-[#E9EDF2]"
              }`}
            >
              <IconFiber className="h-6 w-6" />
            </div>
            <div>
              <span className={`text-sm font-bold ${service === "softbank_hikari" ? "text-accent" : "text-ink"}`}>
                SoftBank 光
              </span>
              <p className="mt-0.5 text-xs text-ink-3">光回線で高速・安定接続</p>
            </div>
            <div className="ml-auto">
              <div
                className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                  service === "softbank_hikari"
                    ? "border-accent bg-accent"
                    : "border-[#D6DBE3]"
                }`}
              >
                {service === "softbank_hikari" && (
                  <svg className="h-3 w-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 13 4 4L19 7" />
                  </svg>
                )}
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setService("softbank_air")}
            className={`group flex items-center gap-4 rounded-[14px] border px-5 py-4 text-left transition ${
              service === "softbank_air"
                ? "border-accent bg-accent/5"
                : "border-[#ECEEF2] hover:border-accent/40"
            }`}
          >
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] ${
                service === "softbank_air"
                  ? "bg-accent text-white"
                  : "bg-line-soft text-ink-3 group-hover:bg-[#E9EDF2]"
              }`}
            >
              <IconWifi className="h-6 w-6" />
            </div>
            <div>
              <span className={`text-sm font-bold ${service === "softbank_air" ? "text-accent" : "text-ink"}`}>
                SoftBank Air
              </span>
              <p className="mt-0.5 text-xs text-ink-3">工事不要・置くだけWiFi</p>
            </div>
            <div className="ml-auto">
              <div
                className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                  service === "softbank_air"
                    ? "border-accent bg-accent"
                    : "border-[#D6DBE3]"
                }`}
              >
                {service === "softbank_air" && (
                  <svg className="h-3 w-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 13 4 4L19 7" />
                  </svg>
                )}
              </div>
            </div>
          </button>
        </div>

        {/* ── Housing type selection with icons ── */}
        <p className="mt-7 mb-3 text-sm font-semibold text-ink">住居タイプを選択してください</p>
        <div className="grid gap-3 md:grid-cols-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSelectHousing("apartment")}
            className={`group flex items-center gap-4 rounded-[14px] border px-5 py-4 text-left transition ${
              housingType === "apartment"
                ? "border-accent bg-accent/5"
                : "border-[#ECEEF2] hover:border-accent/40"
            } disabled:cursor-not-allowed disabled:opacity-60`}
          >
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] ${
                housingType === "apartment"
                  ? "bg-accent text-white"
                  : "bg-line-soft text-ink-3 group-hover:bg-[#E9EDF2]"
              }`}
            >
              <IconApartment className="h-6 w-6" />
            </div>
            <div>
              <span className={`text-sm font-bold ${housingType === "apartment" ? "text-accent" : "text-ink"}`}>
                集合住宅
              </span>
              <p className="mt-0.5 text-xs text-ink-3">マンション・アパートなど</p>
            </div>
            <div className="ml-auto">
              <div
                className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                  housingType === "apartment"
                    ? "border-accent bg-accent"
                    : "border-[#D6DBE3]"
                }`}
              >
                {housingType === "apartment" && (
                  <svg className="h-3 w-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 13 4 4L19 7" />
                  </svg>
                )}
              </div>
            </div>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSelectHousing("house")}
            className={`group flex items-center gap-4 rounded-[14px] border px-5 py-4 text-left transition ${
              housingType === "house"
                ? "border-accent bg-accent/5"
                : "border-[#ECEEF2] hover:border-accent/40"
            } disabled:cursor-not-allowed disabled:opacity-60`}
          >
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] ${
                housingType === "house"
                  ? "bg-accent text-white"
                  : "bg-line-soft text-ink-3 group-hover:bg-[#E9EDF2]"
              }`}
            >
              <IconHouse className="h-6 w-6" />
            </div>
            <div>
              <span className={`text-sm font-bold ${housingType === "house" ? "text-accent" : "text-ink"}`}>
                戸建住宅
              </span>
              <p className="mt-0.5 text-xs text-ink-3">一戸建て住宅</p>
            </div>
            <div className="ml-auto">
              <div
                className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                  housingType === "house"
                    ? "border-accent bg-accent"
                    : "border-[#D6DBE3]"
                }`}
              >
                {housingType === "house" && (
                  <svg className="h-3 w-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 13 4 4L19 7" />
                  </svg>
                )}
              </div>
            </div>
          </button>
        </div>

        {housingType && (
          <form onSubmit={handleSearchPostal} className="mt-7">
            <p className="mb-2 text-sm font-semibold text-ink">郵便番号を入力してください</p>
            <div className="flex items-center gap-2">
              <div className="relative w-40">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-3">〒</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  value={postalCode}
                  onChange={(e) => setPostalCode(formatPostalCode(e.target.value))}
                  placeholder="000-0000"
                  className="w-full rounded-[12px] border border-line bg-page py-2.5 pl-8 pr-3 font-mono text-sm outline-none transition placeholder:text-[#A6AEBB] focus:border-accent focus:ring-2 focus:ring-accent/15"
                />
              </div>
              <button
                type="submit"
                disabled={!canSearchPostal || busy}
                className="inline-flex items-center gap-1.5 rounded-[11px] bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                  <circle cx={11} cy={11} r={8} />
                  <line x1={21} y1={21} x2={16.65} y2={16.65} />
                </svg>
                検索
              </button>
              <button
                type="button"
                onClick={resetFlow}
                className="rounded-[11px] border border-[#E2E5EA] bg-white px-3 py-2.5 text-sm font-medium text-ink-2 transition hover:border-ink"
              >
                リセット
              </button>
            </div>
            <div className="mt-2 flex items-center gap-3 text-xs text-ink-3">
              <a
                href="https://www.post.japanpost.jp/zipcode/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-accent hover:text-accent-dark hover:underline"
              >
                <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1={10} y1={14} x2={21} y2={3} />
                </svg>
                郵便番号を調べる
              </a>
              <span className="text-[#D5DAE2]">|</span>
              <span>郵便番号変更時は新旧両方でご確認ください</span>
            </div>
          </form>
        )}

        {needsBanchi && (
          <form onSubmit={handleSubmitBanchi} className="mt-8 rounded-[16px] border border-[#ECEEF2] bg-white p-5">
            <p className="mb-2 text-sm font-semibold text-ink">番地・号を入力してください</p>
            {resolvedAddress && (
              <div className="mb-3 flex items-center gap-2 rounded-[10px] bg-accent/[.06] px-3 py-2">
                <IconMapPin className="h-4 w-4 shrink-0 text-accent" />
                <p className="text-sm font-medium text-accent-dark">{resolvedAddress}</p>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                value={banchi.num1}
                onChange={(e) => setBanchi((b) => ({ ...b, num1: e.target.value.replace(/[^0-9]/g, "").slice(0, 6) }))}
                placeholder="番地"
                className="w-20 rounded-[11px] border border-line bg-page px-3 py-2 font-mono text-sm outline-none transition placeholder:font-sans placeholder:text-[#A6AEBB] focus:border-accent focus:ring-2 focus:ring-accent/15"
              />
              <span className="text-ink-3">－</span>
              <input
                type="text"
                inputMode="numeric"
                value={banchi.num2}
                onChange={(e) => setBanchi((b) => ({ ...b, num2: e.target.value.replace(/[^0-9]/g, "").slice(0, 6) }))}
                placeholder="号"
                className="w-20 rounded-[11px] border border-line bg-page px-3 py-2 font-mono text-sm outline-none transition placeholder:font-sans placeholder:text-[#A6AEBB] focus:border-accent focus:ring-2 focus:ring-accent/15"
              />
              <span className="text-ink-3">－</span>
              <input
                type="text"
                inputMode="numeric"
                value={banchi.num3}
                onChange={(e) => setBanchi((b) => ({ ...b, num3: e.target.value.replace(/[^0-9]/g, "").slice(0, 6) }))}
                placeholder="枝番"
                className="w-20 rounded-[11px] border border-line bg-page px-3 py-2 font-mono text-sm outline-none transition placeholder:font-sans placeholder:text-[#A6AEBB] focus:border-accent focus:ring-2 focus:ring-accent/15"
              />
              <button
                type="submit"
                disabled={!banchi.num1.trim() || busy}
                className="inline-flex items-center gap-1.5 rounded-[11px] bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                次へ
              </button>
              <button
                type="button"
                onClick={resetFlow}
                className="rounded-[11px] border border-[#E2E5EA] bg-white px-3 py-2.5 text-sm font-medium text-ink-2 transition hover:border-ink"
              >
                リセット
              </button>
            </div>
            <p className="mt-2 text-xs text-ink-3">
              例：「３８－１５」→ 番地に 38、号に 15 を入力。建物名・部屋番号は不要です。
            </p>
          </form>
        )}

        {addressCandidates.length > 0 && (
          <div className="mt-8 rounded-[16px] border border-[#ECEEF2] bg-white p-5">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold text-ink">住所の続きを選択してください</p>
              {candidateHistory.length > 0 && (
                <button
                  type="button"
                  onClick={() => void handleGoBack()}
                  disabled={busy}
                  className="inline-flex items-center gap-1 rounded-[9px] border border-[#E2E5EA] bg-white px-3 py-1.5 text-xs font-medium text-ink-2 transition hover:border-ink disabled:opacity-50"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                  前へ戻る
                </button>
              )}
            </div>
            {(resolvedAddress || selectedTrail.length > 0) && (
              <div className="mb-3 flex items-center gap-2 rounded-[10px] bg-accent/[.06] px-3 py-2">
                <IconMapPin className="h-4 w-4 shrink-0 text-accent" />
                <p className="text-sm font-medium text-accent-dark">
                  {resolvedAddress || formatSelectedTrailAddress(selectedTrail)}
                </p>
              </div>
            )}
            <input
              type="text"
              value={candidateKeyword}
              onChange={(e) => setCandidateKeyword(e.target.value)}
              placeholder="任意のワードで絞り込みできます。"
              className="mb-3 w-full rounded-[11px] border border-line bg-page px-3 py-2.5 text-sm outline-none transition placeholder:text-[#A6AEBB] focus:border-accent focus:ring-2 focus:ring-accent/15"
            />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
              {filteredCandidates.map((candidate) => (
                <button
                  key={candidate.id}
                  type="button"
                  onClick={() => void handleResolveResult(candidate.id)}
                  disabled={busy}
                  className={`rounded-[10px] border px-3 py-2 text-sm font-medium transition ${
                    selectedCandidateId === candidate.id
                      ? "border-accent bg-accent/5 text-accent"
                      : "border-[#ECEEF2] text-ink-2 hover:border-accent/40 hover:bg-page"
                  } disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  {candidate.label}
                </button>
              ))}
            </div>
            {filteredCandidates.length === 0 && (
              <p className="mt-3 text-sm text-ink-3">一致する候補がありません。</p>
            )}
          </div>
        )}

        {result && (
          <div className="mt-8 rounded-[20px] border border-[#ECEEF2] bg-page p-4 md:p-6">
            <div className="rounded-[16px] border border-[#ECEEF2] bg-white p-5 md:p-7">
              <div className="space-y-4">
                {buildResultRows(result).map((row) => (
                  <div key={row.label} className="rounded-[13px] border border-[#ECEEF2] p-4">
                    <p className="font-mono text-[11px] uppercase tracking-[.08em] text-ink-3">{row.label}</p>
                    <p
                      className={`mt-1.5 text-base font-semibold ${
                        row.status === "AVAILABLE"
                          ? "text-ok"
                          : row.status === "UNAVAILABLE"
                            ? "text-danger"
                            : "text-ink-2"
                      }`}
                    >
                      {row.text}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-[13px] border border-warn/25 bg-warn/[.06] p-4">
                <p className="text-sm font-semibold text-warn">ご留意事項</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">
                  お申し込み受付後に行う設備状況確認の結果などにより、サービスのご利用をお待ちいただいたり、
                  サービスをご利用いただけない場合があります。
                </p>
              </div>

              {(resolvedAddress || selectedTrail.length > 0) && (
                <div className="mt-4 flex items-center gap-2 rounded-[10px] bg-page px-3 py-2">
                  <IconMapPin className="h-4 w-4 shrink-0 text-ink-3" />
                  <p className="text-sm text-ink-2">
                    {resolvedAddress || formatSelectedTrailAddress(selectedTrail)}
                  </p>
                </div>
              )}

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={resetFlow}
                  className="rounded-[11px] border border-[#E2E5EA] bg-white px-4 py-2.5 text-sm font-semibold text-ink-2 transition hover:border-ink"
                >
                  料金シミュレーションに戻る
                </button>
                <a
                  href={result.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex rounded-[11px] bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-dark"
                >
                  元ページを開く
                </a>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-8 rounded-[13px] border border-danger/25 bg-danger/[.06] p-4">
            <p className="text-sm font-semibold text-danger">{error.message}</p>
            {error.retryable && addressCandidates.length > 0 && (
              <p className="mt-1 text-xs text-danger/80">
                上の住所候補をもう一度選択してください。
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {error.fallback && (
                <a
                  href={error.fallback.upstreamUrl || SOURCE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex rounded-[11px] bg-white px-4 py-2.5 text-sm font-semibold text-accent ring-1 ring-accent/25 transition hover:bg-accent/5"
                >
                  公式ページで確認する
                </a>
              )}
              {!error.fallback && (
                <a
                  href={SOURCE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex rounded-[11px] bg-white px-4 py-2.5 text-sm font-semibold text-accent ring-1 ring-accent/25 transition hover:bg-accent/5"
                >
                  公式ページで確認する
                </a>
              )}
            </div>
          </div>
        )}

        {busy && <p className="mt-4 font-mono text-xs tracking-[.04em] text-accent">確認中です。しばらくお待ちください...</p>}
      </div>
    </section>
  );
}
