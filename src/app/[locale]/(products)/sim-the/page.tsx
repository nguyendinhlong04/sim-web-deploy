import { prisma } from "@/lib/prisma";
import { enrichWithPricing } from "@/lib/pricing";
import SimTheContent from "./SimTheContent";

export const revalidate = 60;

export default async function SimThePage({
  params,
}: {
  params: { locale: string };
}) {
  const locale = params.locale;

  const rawProducts = await prisma.simProduct
    .findMany({
      where: { status: "PUBLISHED" },
      include: {
        translations: { where: { locale } },
        media: { orderBy: { sortOrder: "asc" } },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    })
    .then((products) => enrichWithPricing(products));

  const products = JSON.parse(JSON.stringify(rawProducts));

  return <SimTheContent products={products} />;
}
