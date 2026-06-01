import { prisma } from "@/lib/prisma";
import { enrichWithPricing } from "@/lib/pricing";
import { fetchSoldCountMap, boostSoldCount } from "@/lib/sold-count";
import SimDetailContent from "./SimDetailContent";

export const revalidate = 60;

export default async function SimProductDetailPage({
  params,
}: {
  params: { locale: string; slug: string };
}) {
  const { locale, slug } = params;

  const rawProduct = await prisma.simProduct.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: {
      translations: { where: { locale } },
      media: { orderBy: { sortOrder: "asc" } },
      infoSections: {
        include: { translations: { where: { locale } } },
        orderBy: { sortOrder: "asc" },
      },
      outrightSkus: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!rawProduct) {
    return <SimDetailContent product={null} allProducts={[]} />;
  }

  // SKU strings don't change through enrichment, so the sold-count lookup can
  // run alongside the pricing enrichments instead of waiting for them.
  const soldCountSkus = [
    rawProduct.sku,
    ...rawProduct.outrightSkus.map((o) => o.sku),
  ].filter(Boolean);

  // Fetch related products and run all SQL-Server pricing/sold-count lookups in
  // parallel (each is an independent round-trip) to cut first-load latency.
  const [relatedRaw, [enrichedProduct], enrichedOutrightSkus, soldCountMap] =
    await Promise.all([
      prisma.simProduct.findMany({
        where: {
          status: "PUBLISHED",
          id: { not: rawProduct.id },
          OR: [{ group: rawProduct.group }, { provider: rawProduct.provider }],
        },
        include: {
          translations: { where: { locale } },
          media: { orderBy: { sortOrder: "asc" } },
          infoSections: {
            include: { translations: { where: { locale } } },
            orderBy: { sortOrder: "asc" },
          },
        },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
        take: 5,
      }),
      enrichWithPricing([rawProduct]),
      enrichWithPricing(rawProduct.outrightSkus),
      fetchSoldCountMap(soldCountSkus),
    ]);

  const enrichedRelated = await enrichWithPricing(relatedRaw);

  const outrightSkusWithSold = enrichedOutrightSkus.map((o) => ({
    ...o,
    soldCount: boostSoldCount(soldCountMap.get(o.sku) ?? 0),
  }));

  const product = JSON.parse(
    JSON.stringify({
      ...enrichedProduct,
      outrightSkus: outrightSkusWithSold,
      soldCount: boostSoldCount(soldCountMap.get(rawProduct.sku) ?? 0),
    })
  );
  const allProducts = JSON.parse(JSON.stringify(enrichedRelated));

  return <SimDetailContent product={product} allProducts={allProducts} />;
}
