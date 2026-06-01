import crypto from "crypto";
import { AreaCheckSession } from "@/lib/area-check/types";
import { assertTransition } from "@/lib/area-check/state-machine";

const SESSION_TTL_MS = 10 * 60 * 1000;
const sessions = new Map<string, AreaCheckSession>();

function now() {
  return Date.now();
}

function purgeExpiredSessions() {
  const t = now();
  for (const [id, session] of sessions) {
    if (session.expiresAt <= t) {
      sessions.delete(id);
    }
  }
}

export function createAreaCheckSession(
  input: Pick<AreaCheckSession, "locale" | "service" | "housingType">,
): AreaCheckSession {
  purgeExpiredSessions();
  const t = now();
  const session: AreaCheckSession = {
    id: crypto.randomUUID(),
    locale: input.locale,
    service: input.service,
    housingType: input.housingType,
    state: "SERVICE_SELECTED",
    createdAt: t,
    updatedAt: t,
    expiresAt: t + SESSION_TTL_MS,
    lock: false,
  };
  sessions.set(session.id, session);
  return session;
}

export function getAreaCheckSession(sessionId: string): AreaCheckSession | null {
  const session = sessions.get(sessionId) ?? null;
  if (!session) return null;
  if (session.expiresAt <= now()) {
    sessions.delete(sessionId);
    return null;
  }
  return session;
}

export function aliasAreaCheckSession(alias: string, session: AreaCheckSession): void {
  sessions.set(alias, session);
}

// Multi-instance support: the in-memory map is only a per-instance hot cache.
// When a request lands on an instance that never saw this session, we rebuild it
// from the encrypted state token the client carries.
export function rehydrateAreaCheckSession(
  blob: Partial<AreaCheckSession> & { id: string },
): AreaCheckSession {
  const t = now();
  const session: AreaCheckSession = {
    id: blob.id,
    locale: blob.locale ?? "ja",
    service: blob.service ?? "softbank_hikari",
    housingType: blob.housingType ?? "apartment",
    state: blob.state ?? "SERVICE_SELECTED",
    createdAt: blob.createdAt ?? t,
    updatedAt: t,
    expiresAt: t + SESSION_TTL_MS,
    lock: false,
    provider: blob.provider,
    postalCode: blob.postalCode,
    addressCandidates: blob.addressCandidates,
    selectedCandidateId: blob.selectedCandidateId,
    result: blob.result,
    upstream: blob.upstream,
  };
  sessions.set(session.id, session);
  return session;
}

// The durable subset that travels in the state token (no lock/expiry/snippets).
export function serializeAreaCheckSession(session: AreaCheckSession): Record<string, unknown> {
  return {
    id: session.id,
    locale: session.locale,
    service: session.service,
    housingType: session.housingType,
    state: session.state,
    provider: session.provider,
    postalCode: session.postalCode,
    addressCandidates: session.addressCandidates,
    selectedCandidateId: session.selectedCandidateId,
    result: session.result,
    upstream: session.upstream,
    createdAt: session.createdAt,
  };
}

export function touchAreaCheckSession(sessionId: string): AreaCheckSession | null {
  const session = getAreaCheckSession(sessionId);
  if (!session) return null;
  session.expiresAt = now() + SESSION_TTL_MS;
  session.updatedAt = now();
  return session;
}

export function transitionAreaCheckSession(
  sessionId: string,
  toState: AreaCheckSession["state"],
): AreaCheckSession | null {
  const session = getAreaCheckSession(sessionId);
  if (!session) return null;
  assertTransition(session.state, toState);
  session.state = toState;
  session.updatedAt = now();
  session.expiresAt = now() + SESSION_TTL_MS;
  return session;
}

export function patchAreaCheckSession(
  sessionId: string,
  patch: Partial<AreaCheckSession>,
): AreaCheckSession | null {
  const session = getAreaCheckSession(sessionId);
  if (!session) return null;
  Object.assign(session, patch, { updatedAt: now(), expiresAt: now() + SESSION_TTL_MS });
  return session;
}

export function acquireSessionLock(sessionId: string): boolean {
  const session = getAreaCheckSession(sessionId);
  if (!session || session.lock) return false;
  session.lock = true;
  session.updatedAt = now();
  return true;
}

export function releaseSessionLock(sessionId: string): void {
  const session = getAreaCheckSession(sessionId);
  if (!session) return;
  session.lock = false;
  session.updatedAt = now();
}
