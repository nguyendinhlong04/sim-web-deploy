import sql from "mssql";
import { getSqlServerPool } from "./sql-server";

type PricingRow = {
  product_id: number;
  start_day: number;
  end_day: number;
  billing_rate: number;
  selling_price: number;
  buyback_price: number;
  billing_collection_day: number;
  free_months: number;
};

type PromotionRow = {
  product_id: number;
  promotion_type: string;
  discount_amount: number;
  end_date: Date;
};

export type ProductPricing = {
  billingRate: number | null;
  sellingPrice: number | null;
  buybackPrice: number | null;
  promoBillingRate: number | null;
  promoSellingPrice: number | null;
  promoSellingEnd: string | null;
  promoBillingEnd: string | null;
  nextBillingDate: string | null;
};

function computeNextBillingDate(
  billingCollectionDay: number,
  freeMonths: number,
  today: Date
): string {
  const todayDay = today.getDate();
  let month = today.getMonth();
  let year = today.getFullYear();

  if (billingCollectionDay >= todayDay) {
    month += freeMonths;
  } else {
    month += 1 + freeMonths;
  }

  if (month > 11) {
    year += Math.floor(month / 12);
    month = month % 12;
  }

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const day = Math.min(billingCollectionDay, daysInMonth);

  return `${String(day).padStart(2, "0")}/${String(month + 1).padStart(2, "0")}/${year}`;
}

const pricingCache = new Map<string, { data: Map<string, ProductPricing>; time: number }>();
const PRICING_CACHE_TTL_MS = 60_000; // 1 minute

export function invalidatePricingCache() {
  pricingCache.clear();
}

/**
 * Fetch pricing_structures and promotions from SQL Server for a batch of SKUs,
 * then compute sellingPrice, billingRate, promos, and nextBillingDate per SKU.
 * Results are cached in-memory for 60s to avoid repeated SQL Server round-trips.
 */
export async function fetchPricingMap(
  skus: string[]
): Promise<Map<string, ProductPricing>> {
  const map = new Map<string, ProductPricing>();
  if (skus.length === 0) return map;

  const cacheKey = [...skus].sort().join(",");
  const now = Date.now();
  const cached = pricingCache.get(cacheKey);
  if (cached && now - cached.time < PRICING_CACHE_TTL_MS) {
    return cached.data;
  }

  let pool: sql.ConnectionPool | null = null;
  try {
    pool = await getSqlServerPool();
  } catch {
    return map;
  }
  if (!pool) return map;

  const today = new Date();
  const todayDay = today.getDate();

  const numericSkus = skus
    .map((s) => parseInt(s, 10))
    .filter((n) => !Number.isNaN(n));

  if (numericSkus.length === 0) return map;

  const inList = numericSkus.join(",");

  try {
    const [pricingResult, promoResult] = await Promise.all([
      pool.request().query<PricingRow>(
        `SELECT product_id, start_day, end_day, billing_rate, selling_price,
                buyback_price, billing_collection_day, free_months
         FROM [dbo].[pricing_structures]
         WHERE product_id IN (${inList}) AND branch_id = 1`
      ),
      pool.request().query<PromotionRow>(
        `SELECT product_id, promotion_type, discount_amount, end_date
         FROM [dbo].[promotions]
         WHERE product_id IN (${inList})
           AND branch_id = 1
           AND CAST(GETDATE() AS DATE) BETWEEN CAST(start_date AS DATE) AND CAST(end_date AS DATE)`
      ),
    ]);

    const pricingRows = pricingResult.recordset ?? [];
    const promoRows = promoResult.recordset ?? [];

    const pricingBySku = new Map<number, PricingRow[]>();
    for (const row of pricingRows) {
      const arr = pricingBySku.get(row.product_id) ?? [];
      arr.push(row);
      pricingBySku.set(row.product_id, arr);
    }

    const promoBySku = new Map<number, PromotionRow[]>();
    for (const row of promoRows) {
      const arr = promoBySku.get(row.product_id) ?? [];
      arr.push(row);
      promoBySku.set(row.product_id, arr);
    }

    for (const sku of skus) {
      const numSku = parseInt(sku, 10);
      if (Number.isNaN(numSku)) continue;

      const pricing: ProductPricing = {
        billingRate: null,
        sellingPrice: null,
        buybackPrice: null,
        promoBillingRate: null,
        promoSellingPrice: null,
        promoSellingEnd: null,
        promoBillingEnd: null,
        nextBillingDate: null,
      };

      const rows = pricingBySku.get(numSku) ?? [];
      const matched = rows.find(
        (r) => todayDay >= r.start_day && todayDay <= r.end_day
      );

      if (matched) {
        pricing.billingRate = matched.billing_rate;
        pricing.sellingPrice = matched.selling_price;
        pricing.buybackPrice = matched.buyback_price ?? null;

        if (matched.billing_collection_day != null && matched.free_months != null) {
          pricing.nextBillingDate = computeNextBillingDate(
            matched.billing_collection_day,
            matched.free_months,
            today
          );
        }
      }

      const promos = promoBySku.get(numSku) ?? [];

      const billingPromo = promos.find((p) => p.promotion_type === "BillingRate");
      if (billingPromo && pricing.billingRate != null) {
        pricing.promoBillingRate = pricing.billingRate - billingPromo.discount_amount;
        pricing.promoBillingEnd = billingPromo.end_date
          ? new Date(billingPromo.end_date).toISOString()
          : null;
      }

      const sellingPromo = promos.find((p) => p.promotion_type === "SellingPrice");
      if (sellingPromo && pricing.sellingPrice != null) {
        pricing.promoSellingPrice = pricing.sellingPrice - sellingPromo.discount_amount;
        pricing.promoSellingEnd = sellingPromo.end_date
          ? new Date(sellingPromo.end_date).toISOString()
          : null;
      }

      map.set(sku, pricing);
    }
  } catch (err) {
    console.error("[pricing] Error fetching pricing data:", err);
  }

  pricingCache.set(cacheKey, { data: map, time: now });
  return map;
}

/**
 * Enrich an array of SimProduct objects (from Prisma) with pricing data from SQL Server.
 * Attaches billingRate, sellingPrice, promoBillingRate, promoSellingPrice,
 * promoSellingEnd, promoBillingEnd, and nextBillingDate to each product.
 */
export async function enrichWithPricing<
  T extends { sku: string },
>(products: T[]): Promise<(T & ProductPricing)[]> {
  const skus = products.map((p) => p.sku).filter(Boolean);
  const pricingMap = await fetchPricingMap(skus);

  return products.map((p) => {
    const pricing = pricingMap.get(p.sku) ?? {
      billingRate: null,
      sellingPrice: null,
      buybackPrice: null,
      promoBillingRate: null,
      promoSellingPrice: null,
      promoSellingEnd: null,
      promoBillingEnd: null,
      nextBillingDate: null,
    };
    return { ...p, ...pricing };
  });
}
