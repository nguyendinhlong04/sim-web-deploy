type RateEntry = {
  windowStart: number;
  count: number;
};

const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 30;
const buckets = new Map<string, RateEntry>();

function now() {
  return Date.now();
}

export function isRateLimited(key: string): boolean {
  const t = now();
  const current = buckets.get(key);

  if (!current || t - current.windowStart >= WINDOW_MS) {
    buckets.set(key, { windowStart: t, count: 1 });
    return false;
  }

  current.count += 1;
  buckets.set(key, current);
  return current.count > MAX_REQUESTS_PER_WINDOW;
}
