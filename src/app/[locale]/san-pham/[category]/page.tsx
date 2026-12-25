import { cache } from "react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import CategoryTabs from "@/components/shop/CategoryTabs";
import PageHeading from "@/components/shop/PageHeading";
import ProductGrid from "@/components/shop/ProductGrid";
import RefreshIfStale from "@/components/shop/RefreshIfStale";
import { localizedAlternates } from "@/lib/seo";
import { getCategories, getProducts } from "@/lib/simcard";

type Props = { params: { locale: string; category: string } };

const loadCategories = cache(getCategories);

// Built and cached on first visit (see the layout).
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params: { locale, category } }: Props) {
  const categories = await loadCategories(locale);
  return {
    title: categories.find((c) => c.key === category)?.name,
    alternates: localizedAlternates(locale, `/san-pham/${category}`),
  };
}

export default async function CategoryPage({
  params: { locale, category },
}: Props) {
  setRequestLocale(locale);
  const categories = await loadCategories(locale);
  const current = categories.find((c) => c.key === category);
  if (!current) notFound();

  const [t, products] = await Promise.all([
    getTranslations({ locale, namespace: "Shop" }),
    getProducts(locale, category),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <RefreshIfStale renderedAt={Date.now()} />
      <PageHeading title={current.name} />
      <CategoryTabs categories={categories} current={category} />
      {products.length > 0 ? (
        <ProductGrid products={products} />
      ) : (
        <p className="py-16 text-center text-ink-2">{t("noProducts")}</p>
      )}
    </div>
  );
}
