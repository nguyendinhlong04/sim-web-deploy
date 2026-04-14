import { prisma } from "@/lib/prisma";
import { enrichWithPricing } from "@/lib/pricing";
import SimDetailContent from "./SimDetailContent";

export const revalidate = 60;

export default async function SimProductDetailPage({
  params,
}: {
  params: { locale: string; slug: string };
}) {
  const { locale, slug } = params;

  const rawProducts = await prisma.simProduct
    .findMany({
      where: { status: "PUBLISHED" },
      include: {
        translations: { where: { locale } },
        media: { orderBy: { sortOrder: "asc" } },
        infoSections: {
          include: { translations: { where: { locale } } },
          orderBy: { sortOrder: "asc" },
        },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    })
    .then((products) => enrichWithPricing(products));

  const allProducts = JSON.parse(JSON.stringify(rawProducts));
  const product = allProducts.find((p: { slug: string }) => p.slug === slug) ?? null;

  return <SimDetailContent product={product} allProducts={allProducts} />;
}
