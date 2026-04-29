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

  const enriched = await prisma.simProduct
    .findMany({
      where: { status: "PUBLISHED" },
      include: {
        translations: { where: { locale } },
        media: { orderBy: { sortOrder: "asc" } },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    })
    .then((products) => enrichWithPricing(products));

  const soldMap = await fetchSoldCountMap(
    enriched.map((p) => p.sku).filter(Boolean)
  );

  const rawProducts = enriched.map((p) => ({
    ...p,
    soldCount: boostSoldCount(soldMap.get(p.sku) ?? 0),
  }));

  const products = JSON.parse(JSON.stringify(rawProducts));

  return <SimTheContent products={products} />;
}
