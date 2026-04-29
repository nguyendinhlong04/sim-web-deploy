/**
 * Fetch total sold quantity for a batch of SKUs from the external admin_sorce
 * SQL Server database. Counts rows in [dbo].[OrderItems] where product_id
 * matches the SKU (product_id is numeric in the source system).
 *
 * Results cached in-memory for 60s to avoid repeated round-trips.
 */
import sql from "mssql";
import { getSqlServerPool } from "./sql-server";

type SoldCountRow = {
  product_id: number;
  sold_count: number;
};

const soldCountCache = new Map<string, { data: Map<string, number>; time: number }>();
const SOLD_COUNT_CACHE_TTL_MS = 60_000;

export function invalidateSoldCountCache() {
  soldCountCache.clear();
}

/**
 * Add a tier-based virtual boost to the raw sold count so the displayed number
 * looks healthier without being too obvious.
 * Tiers (inclusive of 0):
 *   real > 1000 → +3000
 *   real > 500  → +2000
 *   real > 100  → +1000
 *   real > 50   → +500
 *   real ≤ 50   → +300  (also applies when real = 0)
 */
export function boostSoldCount(real: number): number {
  const safe = Math.max(0, real);
  let boost = 300;
  if (safe > 1000) boost = 3000;
  else if (safe > 500) boost = 2000;
  else if (safe > 100) boost = 1000;
  else if (safe > 50) boost = 500;
  return safe + boost;
}

export async function fetchSoldCountMap(
  skus: string[]
): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (skus.length === 0) return map;

  const cacheKey = [...skus].sort().join(",");
  const now = Date.now();
  const cached = soldCountCache.get(cacheKey);
  if (cached && now - cached.time < SOLD_COUNT_CACHE_TTL_MS) {
    return cached.data;
  }

  let pool: sql.ConnectionPool | null = null;
  try {
    pool = await getSqlServerPool();
  } catch {
    return map;
  }
  if (!pool) return map;

  const numericSkus = skus
    .map((s) => parseInt(s, 10))
    .filter((n) => !Number.isNaN(n));

  if (numericSkus.length === 0) return map;

  const inList = numericSkus.join(",");

  try {
    const result = await pool.request().query<SoldCountRow>(
      `SELECT product_id, COUNT(*) AS sold_count
         FROM [dbo].[OrderItems]
         WHERE product_id IN (${inList})
         GROUP BY product_id`
    );

    const rows = result.recordset ?? [];
    const bySku = new Map<number, number>();
    for (const row of rows) {
      bySku.set(row.product_id, Number(row.sold_count) || 0);
    }

    for (const sku of skus) {
      const numSku = parseInt(sku, 10);
      if (Number.isNaN(numSku)) continue;
      map.set(sku, bySku.get(numSku) ?? 0);
    }
  } catch (err) {
    console.error("[sold-count] Error fetching sold counts:", err);
  }

  soldCountCache.set(cacheKey, { data: map, time: now });
  return map;
}

/**
 * Convenience: get sold count for a single SKU.
 */
export async function fetchSoldCount(sku: string): Promise<number> {
  const map = await fetchSoldCountMap([sku]);
  return map.get(sku) ?? 0;
}

export { SOLD_LABELS, NUMBER_LOCALE_MAP } from "./sold-labels";
