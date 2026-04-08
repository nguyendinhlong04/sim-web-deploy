"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getAddressLookupLabels } from "@/lib/pricing-labels";

type AddressCandidate = { id: string; label: string };
type StepErrorPayload = { errorCode?: string; message?: string; fallback?: { upstreamUrl?: string } };

type HistoryEntry = {
  candidates: AddressCandidate[];
  resolvedAddress: string;
  trail: string[];
};

type Props = {
  isOpen: boolean;
  postalCode: string;
  locale: string;
  onClose: () => void;
  onAddressSelected: (address: string) => void;
};

export default function AddressLookupModal({
  isOpen,
  postalCode,
  locale,
  onClose,
  onAddressSelected,
}: Props) {
  const L = getAddressLookupLabels(locale);
  const isApiError = (data: unknown): data is StepErrorPayload =>
    Boolean(data && typeof data === "object" && "errorCode" in data);

  const [sessionId, setSessionId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addressCandidates, setAddressCandidates] = useState<AddressCandidate[]>([]);
  const [resolvedAddress, setResolvedAddress] = useState("");
  const [selectedTrail, setSelectedTrail] = useState<string[]>([]);
  const [candidateKeyword, setCandidateKeyword] = useState("");
  const [candidateHistory, setCandidateHistory] = useState<HistoryEntry[]>([]);
  const [done, setDone] = useState(false);

  const initRef = useRef(false);

  const reset = useCallback(() => {
    setSessionId("");
    setBusy(false);
    setError(null);
    setAddressCandidates([]);
    setResolvedAddress("");
    setSelectedTrail([]);
    setCandidateKeyword("");
    setCandidateHistory([]);
    setDone(false);
    initRef.current = false;
  }, []);

  useEffect(() => {
    if (!isOpen) {
      reset();
    }
  }, [isOpen, reset]);

  useEffect(() => {
    if (!isOpen || initRef.current || postalCode.length !== 7) return;
    initRef.current = true;
    void startFlow(postalCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, postalCode]);

  async function createSession(): Promise<string | null> {
    const res = await fetch("/api/area-check/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        locale: "ja",
        service: "softbank_hikari",
        housingType: "apartment",
      }),
    });
    const data = await res.json();
    if (!res.ok || isApiError(data)) return null;
    return data.sessionId as string;
  }

  async function selectCandidateStep(
    sid: string,
    candidateId: string,
    trail: string[],
    candidates: AddressCandidate[],
  ): Promise<{ ok: boolean; data?: Record<string, unknown> }> {
    const res = await fetch("/api/area-check/step", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: sid,
        action: "SELECT_ADDRESS_CANDIDATE",
        candidateId,
        service: "softbank_hikari",
        housingType: "apartment",
        postalCode,
        candidatePath: trail.join("|"),
        addressCandidates: candidates,
      }),
    });
    const data = await res.json();
    return { ok: res.ok && !isApiError(data), data };
  }

  async function startFlow(postal: string) {
    setBusy(true);
    setError(null);

    try {
      const sid = await createSession();
      if (!sid) {
        setError(L.errorSession);
        return;
      }
      setSessionId(sid);

      const res = await fetch("/api/area-check/step", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sid,
          action: "SEARCH_BY_POSTAL",
          postalCode: postal,
          service: "softbank_hikari",
          housingType: "apartment",
        }),
      });

      const data = await res.json();
      if (!res.ok || isApiError(data)) {
        setError(data.message || L.errorSearch);
        return;
      }

      if (data.resolvedAddress) {
        setResolvedAddress(data.resolvedAddress as string);
      }

      if (data.state === "ADDRESS_CANDIDATES_READY") {
        const candidates: AddressCandidate[] = data.addressCandidates ?? [];
        if (candidates.length === 1) {
          // Auto-select when only one candidate
          void autoSelectSingle(sid, candidates[0], [], candidates, data.resolvedAddress as string || "");
          return;
        }
        setAddressCandidates(candidates);
        setCandidateKeyword("");
        return;
      }

      if (data.state === "RESULT_READY") {
        const addr = (data.resolvedAddress as string) || "";
        setDone(true);
        if (addr) {
          onAddressSelected(addr);
          onClose();
        }
      }
    } catch {
      setError(L.errorSearch);
    } finally {
      setBusy(false);
    }
  }

  async function handleSelectCandidate(candidateId: string) {
    if (!sessionId || busy) return;

    setBusy(true);
    setError(null);

    setCandidateHistory((prev) => [
      ...prev,
      { candidates: addressCandidates, resolvedAddress, trail: selectedTrail },
    ]);

    try {
      const { ok, data } = await selectCandidateStep(
        sessionId,
        candidateId,
        selectedTrail,
        addressCandidates,
      );
      if (!ok) {
        const apiError = (data ?? {}) as StepErrorPayload;
        setError(apiError.message || L.errorResolve);
        setCandidateHistory((prev) => prev.slice(0, -1));
        return;
      }

      if (data?.resolvedAddress) {
        setResolvedAddress(data.resolvedAddress as string);
      }

      if (data?.state === "ADDRESS_CANDIDATES_READY") {
        const newTrail = [...selectedTrail, candidateId];
        const candidates = (data.addressCandidates ?? []) as AddressCandidate[];
        if (candidates.length === 1) {
          setSelectedTrail(newTrail);
          setResolvedAddress((data.resolvedAddress as string) || resolvedAddress);
          void autoSelectSingle(sessionId, candidates[0], newTrail, candidates, (data.resolvedAddress as string) || resolvedAddress);
          return;
        }
        setSelectedTrail(newTrail);
        setAddressCandidates(candidates);
        setCandidateKeyword("");
        return;
      }

      if (data?.state === "RESULT_READY") {
        setSelectedTrail((prev) => [...prev, candidateId]);
        const addr = (data.resolvedAddress as string) || resolvedAddress;
        setResolvedAddress(addr);
        setDone(true);
        if (addr) {
          onAddressSelected(addr);
          onClose();
        }
      }
    } catch {
      setError(L.errorResolve);
      setCandidateHistory((prev) => prev.slice(0, -1));
    } finally {
      setBusy(false);
    }
  }

  async function autoSelectSingle(
    sid: string,
    candidate: AddressCandidate,
    trail: string[],
    candidates: AddressCandidate[],
    currentAddress: string,
  ) {
    // Keep busy=true (caller already set it), loop until multi-choice or result
    let currentTrail = trail;
    let currentCandidates = candidates;
    let pick = candidate;
    let addr = currentAddress;

    for (let guard = 0; guard < 15; guard++) {
      const { ok, data } = await selectCandidateStep(sid, pick.id, currentTrail, currentCandidates);
      if (!ok) {
        const apiError = (data ?? {}) as StepErrorPayload;
        setError(apiError.message || L.errorResolve);
        setBusy(false);
        return;
      }
      if (data?.resolvedAddress) addr = data.resolvedAddress as string;
      setResolvedAddress(addr);

      if (data?.state === "RESULT_READY") {
        const newTrail = [...currentTrail, pick.id];
        setSelectedTrail(newTrail);
        setDone(true);
        setBusy(false);
        if (addr) { onAddressSelected(addr); onClose(); }
        return;
      }

      if (data?.state === "ADDRESS_CANDIDATES_READY") {
        const newTrail = [...currentTrail, pick.id];
        const nextCandidates = (data.addressCandidates ?? []) as AddressCandidate[];
        setCandidateHistory((prev) => [...prev, { candidates: currentCandidates, resolvedAddress: addr, trail: currentTrail }]);

        if (nextCandidates.length === 1) {
          currentTrail = newTrail;
          currentCandidates = nextCandidates;
          pick = nextCandidates[0];
          setSelectedTrail(newTrail);
          continue;
        }
        setSelectedTrail(newTrail);
        setAddressCandidates(nextCandidates);
        setCandidateKeyword("");
        setBusy(false);
        return;
      }

      setBusy(false);
      return;
    }
    setBusy(false);
  }

  async function handleGoBack() {
    if (candidateHistory.length === 0 || busy) return;

    setBusy(true);
    const prev = candidateHistory[candidateHistory.length - 1];
    setCandidateHistory((h) => h.slice(0, -1));

    try {
      await fetch("/api/area-check/step", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          action: "GO_BACK",
          candidatePath: prev.trail.join("|"),
          addressCandidates: prev.candidates,
        }),
      });
    } catch {
      /* best-effort */
    }

    setAddressCandidates(prev.candidates);
    setResolvedAddress(prev.resolvedAddress);
    setSelectedTrail(prev.trail);
    setCandidateKeyword("");
    setBusy(false);
  }

  function handleAcceptCurrent() {
    if (resolvedAddress) {
      onAddressSelected(resolvedAddress);
      onClose();
    }
  }

  const filteredCandidates = useMemo(() => {
    const keyword = candidateKeyword.trim();
    if (!keyword) return addressCandidates;
    const toHalf = (s: string) =>
      s.replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0));
    const toFull = (s: string) =>
      s.replace(/[0-9]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 0xfee0));
    const nk = toHalf(keyword);
    const fk = toFull(keyword);
    return addressCandidates.filter((c) => {
      const lh = toHalf(c.label);
      return c.label.includes(keyword) || c.label.includes(fk) || lh.includes(nk);
    });
  }, [addressCandidates, candidateKeyword]);

  const currentStepTitle = useMemo(() => {
    const level = selectedTrail.length + 1;
    if (level <= 1) return "住所を選択";
    if (level === 2) return "番地・丁目を選択";
    if (level === 3) return "建物名を選択";
    if (level === 4) return "部屋番号を選択";
    return `詳細候補を選択（${level}段階目）`;
  }, [selectedTrail.length]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="relative max-h-[85vh] w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h3 className="text-base font-bold text-gray-900">{L.title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <line x1={18} y1={6} x2={6} y2={18} />
              <line x1={6} y1={6} x2={18} y2={18} />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[calc(85vh-120px)] overflow-y-auto p-5">
          {/* Loading */}
          {busy && addressCandidates.length === 0 && !error && (
            <div className="flex flex-col items-center gap-3 py-12">
              <svg className="h-8 w-8 animate-spin text-blue-500" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx={12} cy={12} r={10} stroke="currentColor" strokeWidth={4} />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <p className="text-sm text-gray-500">{L.searching}</p>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-center">
              <p className="text-sm text-red-700">{error}</p>
              <button
                type="button"
                onClick={onClose}
                className="mt-3 rounded-md bg-red-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-red-700"
              >
                {L.close}
              </button>
            </div>
          )}

          {/* Done without address (edge case) */}
          {done && !resolvedAddress && !error && (
            <div className="py-8 text-center">
              <p className="text-sm text-gray-600">{L.cannotResolve}</p>
              <button
                type="button"
                onClick={onClose}
                className="mt-3 rounded-md bg-gray-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-gray-700"
              >
                {L.close}
              </button>
            </div>
          )}

          {/* Candidates */}
          {!error && !done && addressCandidates.length > 0 && (
            <div className="relative">
              {/* Inline loading overlay */}
              {busy && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-lg bg-white/80 backdrop-blur-[1px]">
                  <svg className="h-7 w-7 animate-spin text-blue-500" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx={12} cy={12} r={10} stroke="currentColor" strokeWidth={4} />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  <p className="mt-2 text-sm font-medium text-blue-600">{L.processing}</p>
                </div>
              )}

              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-gray-900">{L.selectNext}</p>
                  <p className="text-xs text-gray-500">{currentStepTitle}</p>
                </div>
                {candidateHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleGoBack()}
                    disabled={busy}
                    className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
                  >
                    <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                      <path d="m15 18-6-6 6-6" />
                    </svg>
                    {L.goBack}
                  </button>
                )}
              </div>

              {/* Resolved address trail */}
              {resolvedAddress && (
                <div className="mb-3 flex items-center gap-2 rounded-md bg-blue-50 px-3 py-2">
                  <svg className="h-4 w-4 shrink-0 text-blue-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                    <circle cx={12} cy={10} r={3} />
                  </svg>
                  <p className="text-sm font-medium text-blue-800">{resolvedAddress}</p>
                </div>
              )}

              {/* Accept current address button */}
              {resolvedAddress && (
                <button
                  type="button"
                  onClick={handleAcceptCurrent}
                  disabled={busy}
                  className="mb-3 w-full rounded-lg border-2 border-green-500 bg-green-50 px-4 py-2 text-sm font-semibold text-green-700 transition hover:bg-green-100 disabled:opacity-50"
                >
                  {L.useThisAddress}
                </button>
              )}

              {/* Filter */}
              <input
                type="text"
                value={candidateKeyword}
                onChange={(e) => setCandidateKeyword(e.target.value)}
                placeholder={L.filterPlaceholder}
                disabled={busy}
                className="mb-3 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:opacity-50"
              />

              {/* Candidate grid */}
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {filteredCandidates.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => void handleSelectCandidate(c.id)}
                    disabled={busy}
                    className="rounded-md border border-gray-200 px-2 py-2 text-sm font-medium text-gray-700 transition hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              {filteredCandidates.length === 0 && (
                <p className="mt-4 text-center text-sm text-gray-400">{L.noMatch}</p>
              )}
            </div>
          )}
        </div>

        {/* Footer loading bar */}
        {busy && addressCandidates.length > 0 && (
          <div className="border-t border-gray-100 px-5 py-3">
            <div className="flex items-center gap-2 text-xs text-blue-600">
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx={12} cy={12} r={10} stroke="currentColor" strokeWidth={4} />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              {L.processing}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
