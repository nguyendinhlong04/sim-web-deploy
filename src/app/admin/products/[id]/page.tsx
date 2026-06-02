import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ProductForm from "./ProductForm";

// Auth is enforced by middleware for all /admin routes, so reading directly
// from Prisma here is safe. Always render fresh.
export const dynamic = "force-dynamic";

export default async function AdminProductEditPage({
  params,
}: {
  params: { id: string };
}) {
  const isNew = params.id === "new";

  // Categories (for the dropdown) and the product load in parallel.
  const [categoriesRaw, productRaw] = await Promise.all([
    prisma.productCategory.findMany({
      orderBy: [{ sortOrder: "asc" }],
      select: {
        id: true,
        name: true,
        translations: { select: { locale: true, name: true } },
      },
    }),
    isNew
      ? Promise.resolve(null)
      : prisma.product.findUnique({
          where: { id: params.id },
          include: {
            category: true,
            translations: true,
            media: { orderBy: { sortOrder: "asc" } },
            specs: { orderBy: { sortOrder: "asc" } },
            variants: { orderBy: { sortOrder: "asc" } },
          },
        }),
  ]);

  if (!isNew && !productRaw) notFound();

  const categories = JSON.parse(JSON.stringify(categoriesRaw));
  const initialData = productRaw ? JSON.parse(JSON.stringify(productRaw)) : null;

  return <ProductForm initialData={initialData} categories={categories} />;
}
