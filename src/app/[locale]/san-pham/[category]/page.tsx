import { cache } from "react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import PageHeading from "@/components/shop/PageHeading";
import ProductBrowser from "@/components/shop/ProductBrowser";
import RefreshIfStale from "@/components/shop/RefreshIfStale";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { localizedAlternates } from "@/lib/seo";
import { getCategories, getProducts } from "@/lib/simcard";

type Props = { params: { locale: string; category: string } };

const loadCategories = cache(getCategories);

// Built and cached on first visit (see the layout).
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params: { locale, category },
}: Props) {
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

  const isSim = category === "sim";
  const [nav, pages, t, products] = await Promise.all([
    getTranslations({ locale, namespace: "Nav" }),
    getTranslations({ locale, namespace: "Pages" }),
    getTranslations({ locale, namespace: "Products" }),
    getProducts(locale, category),
  ]);
  const crumbs = [{ label: nav("home"), href: `/${locale}` }];

  return (
    <section>
      <RefreshIfStale renderedAt={Date.now()} />
      <Breadcrumb
        items={
          isSim
            ? [...crumbs, { label: nav("sim") }]
            : [
                ...crumbs,
                { label: t("title"), href: `/${locale}/san-pham` },
                { label: current.name },
              ]
        }
      />
      <div className="mt-5">
        {isSim ? (
          <PageHeading
            eyebrow={pages("simEyebrow")}
            title={pages("sim")}
            description={pages("simDesc")}
          />
        ) : (
          <PageHeading eyebrow={t("title")} title={current.name} />
        )}
      </div>
      <ProductBrowser products={products} isSim={isSim} />
    </section>
  );
}
