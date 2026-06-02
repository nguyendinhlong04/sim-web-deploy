/* ──────────────────────────────────────────────────────────────────────────
 * Pluggable TTL cache for area-check.
 *
 * Default backend = in-process Map: zero-config, but per-instance and lost on
 * cold start. That already cuts NTT requests for repeated/popular lookups on a
 * warm instance and for back-to-back checks of the same building.
 *
 * To make it PERSISTENT + cross-instance on Vercel (the real throttle fix),
 * replace the two `backend` functions below with Vercel KV / Upstash Redis or a
 * Prisma table — the call sites (cacheGet/cacheSet) stay the same. Example:
 *
 *   import { kv } from "@vercel/kv";
 *   backend.get = async (k) => (await kv.get(k)) ?? null;
 *   backend.set = async (k, v, ttlMs) => { await kv.set(k, v, { px: ttlMs }); };
 *
 * Disable entirely with AREA_CACHE_DISABLED=true.
 * ────────────────────────────────────────────────────────────────────────── */

type Entry = { value: unknown; expiresAt: number };

const mem = new Map<string, Entry>();
const MAX_ENTRIES = 5000;
const DISABLED = process.env.AREA_CACHE_DISABLED?.toLowerCase() === "true";

const backend = {
  async get(key: string): Promise<unknown | null> {
    const e = mem.get(key);
    if (!e) return null;
    if (e.expiresAt <= Date.now()) {
      mem.delete(key);
      return null;
    }
    return e.value;
  },
  async set(key: string, value: unknown, ttlMs: number): Promise<void> {
    if (mem.size >= MAX_ENTRIES) {
      const now = Date.now();
      for (const [k, e] of mem) if (e.expiresAt <= now) mem.delete(k);
      if (mem.size >= MAX_ENTRIES) mem.delete(mem.keys().next().value as string);
    }
    mem.set(key, { value, expiresAt: Date.now() + ttlMs });
  },
};

export async function cacheGet<T>(key: string): Promise<T | null> {
  if (DISABLED) return null;
  try {
    return (await backend.get(key)) as T | null;
  } catch {
    return null;
  }
}

export async function cacheSet<T>(key: string, value: T, ttlMs: number): Promise<void> {
  if (DISABLED) return;
  try {
    await backend.set(key, value, ttlMs);
  } catch {
    /* cache failures must never break the flow */
  }
}

// TTLs: address data is essentially static; availability changes very rarely.
export const CACHE_TTL = {
  VERDICT: 3 * 24 * 60 * 60 * 1000, // 3 days
  CHOME: 14 * 24 * 60 * 60 * 1000, // 2 weeks (static address data)
} as const;
