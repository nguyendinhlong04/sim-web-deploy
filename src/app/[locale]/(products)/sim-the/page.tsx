import { setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { enrichWithPricing } from "@/lib/pricing";
import { fetchSoldCountMap, boostSoldCount } from "@/lib/sold-count";
import SimTheContent from "./SimTheContent";

export const revalidate = 60;

export default async function SimThePage({
  params,
}: {
  params: { locale: string };
}) {
  const locale = params.locale;
  setRequestLocale(locale);

  const productRows = await prisma.simProduct.findMany({
    where: { status: "PUBLISHED" },
    include: {
      translations: { where: { locale } },
      media: { orderBy: { sortOrder: "asc" } },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  // Pricing and sold-count both come from SQL Server and only need the SKUs we
  // already have, so run them in parallel instead of one after the other.
  const [enriched, soldMap] = await Promise.all([
    enrichWithPricing(productRows),
    fetchSoldCountMap(productRows.map((p) => p.sku).filter(Boolean)),
  ]);

  const rawProducts = enriched.map((p) => ({
    ...p,
    soldCount: boostSoldCount(soldMap.get(p.sku) ?? 0),
  }));

  const products = JSON.parse(JSON.stringify(rawProducts));

  return <SimTheContent products={products} />;
}
