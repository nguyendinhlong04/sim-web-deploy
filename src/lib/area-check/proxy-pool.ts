import { prisma } from "@/lib/prisma";
import { resetProxyAgents } from "@/lib/area-check/proxy-fetch";

/**
 * Residential proxy pool for the NTT area check, backed by the `AreaProxy` table
 * (managed in /admin/proxies). The runner rotates across enabled proxies and
 * fails over on /cmn/busy, so as long as one healthy proxy responds the check
 * succeeds. With zero proxies configured it returns null → direct connection
 * (the previous behaviour), so nothing breaks before proxies are added.
 */

export type ProxyRec = {
  id: string;
  label: string;
  protocol: string;
  host: string;
  port: number;
  username: string | null;
  password: string | null;
  priority: number;
};

let cache: { at: number; list: ProxyRec[] } | null = null;
const CACHE_MS = 30_000;
let rr = 0;

async function loadProxies(): Promise<ProxyRec[]> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.list;
  try {
    const list = await prisma.areaProxy.findMany({
      where: { enabled: true },
      orderBy: [{ priority: "asc" }, { failCount: "asc" }, { id: "asc" }],
      select: { id: true, label: true, protocol: true, host: true, port: true, username: true, password: true, priority: true },
    });
    cache = { at: Date.now(), list };
    return list;
  } catch (e) {
    console.error("[proxy-pool] load failed:", (e as { message?: string })?.message);
    return cache?.list ?? [];
  }
}

export function invalidateProxyCache(): void {
  cache = null;
  resetProxyAgents();
}

export async function hasProxies(): Promise<boolean> {
  return (await loadProxies()).length > 0;
}

export async function proxyCount(): Promise<number> {
  return (await loadProxies()).length;
}

/** Round-robin pick among enabled proxies, skipping any already tried this run. */
export async function pickProxy(exclude?: Set<string>): Promise<ProxyRec | null> {
  const list = await loadProxies();
  const avail = exclude ? list.filter((p) => !exclude.has(p.id)) : list;
  if (!avail.length) return null;
  const p = avail[rr % avail.length];
  rr = (rr + 1) % Math.max(1, avail.length);
  return p;
}

const scheme = (p: ProxyRec) => (p.protocol === "https" ? "https" : "http");

/** undici/dispatcher URL (with credentials) for the node-side fetch wrapper. */
export function proxyUrl(p: ProxyRec): string {
  const auth = p.username
    ? `${encodeURIComponent(p.username)}:${encodeURIComponent(p.password ?? "")}@`
    : "";
  return `${scheme(p)}://${auth}${p.host}:${p.port}`;
}

/** Playwright launch proxy config (credentials passed separately). */
export function playwrightProxy(p: ProxyRec): { server: string; username?: string; password?: string } {
  const cfg: { server: string; username?: string; password?: string } = {
    server: `${scheme(p)}://${p.host}:${p.port}`,
  };
  if (p.username) {
    cfg.username = p.username;
    cfg.password = p.password ?? "";
  }
  return cfg;
}

/** Record a proxy outcome (fire-and-forget; resets failCount on success). */
export function markProxyResult(id: string, ok: boolean, error?: string): void {
  const data = ok
    ? { lastOkAt: new Date(), lastUsedAt: new Date(), failCount: 0, lastError: null }
    : { lastFailAt: new Date(), lastUsedAt: new Date(), failCount: { increment: 1 }, lastError: (error ?? "").slice(0, 300) };
  prisma.areaProxy.update({ where: { id }, data }).catch(() => {});
}
