import crypto from "crypto";
import fs from "fs";
import path from "path";
import { AreaCheckSession } from "@/lib/area-check/types";
import { assertTransition } from "@/lib/area-check/state-machine";

const SESSION_TTL_MS = 10 * 60 * 1000;

function now() {
  return Date.now();
}

function sessionsDir() {
  return path.join(process.cwd(), ".next", "area-check-sessions");
}

function ensureSessionsDir() {
  fs.mkdirSync(sessionsDir(), { recursive: true });
}

function sessionPath(sessionId: string) {
  return path.join(sessionsDir(), `${sessionId}.json`);
}

function readSession(sessionId: string): AreaCheckSession | null {
  try {
    const filePath = sessionPath(sessionId);
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, "utf8");
    return JSON.parse(raw) as AreaCheckSession;
  } catch {
    return null;
  }
}

function writeSession(session: AreaCheckSession) {
  ensureSessionsDir();
  fs.writeFileSync(sessionPath(session.id), JSON.stringify(session), "utf8");
}

function deleteSession(sessionId: string) {
  const filePath = sessionPath(sessionId);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

function purgeExpiredSessions() {
  ensureSessionsDir();
  const files = fs.readdirSync(sessionsDir());
  const t = now();
  for (const file of files) {
    if (!file.endsWith(".json")) continue;
    const id = file.slice(0, -5);
    const session = readSession(id);
    if (!session || session.expiresAt <= t) {
      deleteSession(id);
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
  writeSession(session);
  return session;
}

export function getAreaCheckSession(sessionId: string): AreaCheckSession | null {
  const session = readSession(sessionId);
  if (!session) return null;
  if (session.expiresAt <= now()) {
    deleteSession(sessionId);
    return null;
  }
  return session;
}

export function touchAreaCheckSession(sessionId: string): AreaCheckSession | null {
  const session = getAreaCheckSession(sessionId);
  if (!session) return null;
  session.expiresAt = now() + SESSION_TTL_MS;
  session.updatedAt = now();
  writeSession(session);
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
  writeSession(session);
  return session;
}

export function patchAreaCheckSession(
  sessionId: string,
  patch: Partial<AreaCheckSession>,
): AreaCheckSession | null {
  const session = getAreaCheckSession(sessionId);
  if (!session) return null;
  const next = { ...session, ...patch, updatedAt: now(), expiresAt: now() + SESSION_TTL_MS };
  writeSession(next);
  return next;
}

export function acquireSessionLock(sessionId: string): boolean {
  const session = getAreaCheckSession(sessionId);
  if (!session || session.lock) return false;
  session.lock = true;
  session.updatedAt = now();
  writeSession(session);
  return true;
}

export function releaseSessionLock(sessionId: string): void {
  const session = getAreaCheckSession(sessionId);
  if (!session) return;
  session.lock = false;
  session.updatedAt = now();
  writeSession(session);
}
