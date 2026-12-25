import { getTranslations, setRequestLocale } from "next-intl/server";
import CategoryTabs from "@/components/shop/CategoryTabs";
import PageHeading from "@/components/shop/PageHeading";
import ProductGrid from "@/components/shop/ProductGrid";
import RefreshIfStale from "@/components/shop/RefreshIfStale";
import { localizedAlternates } from "@/lib/seo";
import { getCategories, getProducts } from "@/lib/simcard";

type Props = { params: { locale: string } };

export async function generateMetadata({ params: { locale } }: Props) {
  const t = await getTranslations({ locale, namespace: "Shop" });
  return {
    title: t("allProducts"),
    alternates: localizedAlternates(locale, "/san-pham"),
  };
}

export default async function ProductsPage({ params: { locale } }: Props) {
  setRequestLocale(locale);
  const [t, categories, products] = await Promise.all([
    getTranslations({ locale, namespace: "Shop" }),
    getCategories(locale),
    getProducts(locale),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <RefreshIfStale renderedAt={Date.now()} />
      <PageHeading title={t("allProducts")} />
      <CategoryTabs categories={categories} />
      <ProductGrid products={products} />
    </div>
  );
}
