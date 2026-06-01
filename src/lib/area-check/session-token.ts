import crypto from "crypto";

/**
 * Stateless session state for serverless / multi-instance deploys.
 *
 * The area-check flow's per-session state (upstream cookies + csrf + the
 * accumulated address selection) is small and serializable. Instead of a
 * server-side store (Redis/DB), we encrypt it into a token the client holds and
 * sends back on every step. Any Vercel instance can decrypt + continue — no
 * shared store, no sticky sessions. The in-memory session map is kept only as a
 * per-instance hot cache; on a miss we rehydrate from this token.
 *
 * AES-256-GCM gives confidentiality (upstream cookies are sensitive) + integrity
 * (the client cannot tamper with or forge state).
 */

const ALG = "aes-256-gcm";
const DEFAULT_TTL_MS = 10 * 60 * 1000;

function getKey(): Buffer {
  const secret =
    process.env.AREA_CHECK_TOKEN_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.AUTH_SECRET ||
    "area-check-insecure-dev-secret-set-AREA_CHECK_TOKEN_SECRET";
  return crypto.createHash("sha256").update(secret).digest(); // 32 bytes
}

export function encodeStateToken(payload: Record<string, unknown>, ttlMs = DEFAULT_TTL_MS): string {
  const body = JSON.stringify({ ...payload, _exp: Date.now() + ttlMs });
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALG, getKey(), iv);
  const enc = Buffer.concat([cipher.update(body, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString("base64url");
}

export function decodeStateToken<T = Record<string, unknown>>(token: string | undefined | null): T | null {
  if (!token || typeof token !== "string") return null;
  try {
    const buf = Buffer.from(token, "base64url");
    if (buf.length < 28) return null;
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const enc = buf.subarray(28);
    const decipher = crypto.createDecipheriv(ALG, getKey(), iv);
    decipher.setAuthTag(tag);
    const dec = Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
    const obj = JSON.parse(dec) as { _exp?: number } & T;
    if (typeof obj._exp === "number" && obj._exp < Date.now()) return null;
    return obj as T;
  } catch {
    return null;
  }
}
