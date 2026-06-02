import { prisma } from "@/lib/prisma";
import CategoriesClient from "./CategoriesClient";

// Auth enforced by middleware for /admin; safe to read Prisma directly. Fresh.
export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const categoriesRaw = await prisma.productCategory.findMany({
    orderBy: [{ sortOrder: "asc" }],
    include: {
      translations: { select: { locale: true, name: true, description: true } },
      _count: { select: { products: true } },
    },
  });

  const initialCategories = JSON.parse(JSON.stringify(categoriesRaw));

  return <CategoriesClient initialCategories={initialCategories} />;
}
