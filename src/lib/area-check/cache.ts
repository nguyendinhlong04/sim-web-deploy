type CacheEntry<T> = {
  value: T;
  expiresAt: number;
};

const DEFAULT_TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, CacheEntry<unknown>>();

function now() {
  return Date.now();
}

export function getCache<T>(key: string): T | null {
  const item = cache.get(key) as CacheEntry<T> | undefined;
  if (!item) return null;
  if (item.expiresAt <= now()) {
    cache.delete(key);
    return null;
  }
  return item.value;
}

export function setCache<T>(key: string, value: T, ttlMs = DEFAULT_TTL_MS): void {
  cache.set(key, {
    value,
    expiresAt: now() + ttlMs,
  });
}
