import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import SimProductForm from "./SimProductForm";

// Admin form: always render fresh data; auth is already enforced by middleware
// for every /admin route, so a direct Prisma read here is safe.
export const dynamic = "force-dynamic";

export default async function AdminSimProductEditPage({
  params,
}: {
  params: { id: string };
}) {
  if (params.id === "new") {
    return <SimProductForm initialData={null} />;
  }

  const product = await prisma.simProduct.findUnique({
    where: { id: params.id },
    include: {
      translations: true,
      media: { orderBy: { sortOrder: "asc" } },
      infoSections: {
        include: { translations: true },
        orderBy: { sortOrder: "asc" },
      },
      outrightSkus: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!product) notFound();

  // Serialize Date fields (promoStart/promoEnd/...) to ISO strings for the
  // client form, which slices them to yyyy-mm-dd for <input type="date">.
  const initialData = JSON.parse(JSON.stringify(product));

  return <SimProductForm initialData={initialData} />;
}
