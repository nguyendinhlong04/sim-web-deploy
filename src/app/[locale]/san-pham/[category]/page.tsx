import { cache } from "react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import CategoryRail from "@/components/shop/CategoryRail";
import FibreCheck from "@/components/shop/FibreCheck";
import PageHeading from "@/components/shop/PageHeading";
import ProductBrowser from "@/components/shop/ProductBrowser";
import RefreshIfStale from "@/components/shop/RefreshIfStale";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { describeProducts, pageMetadata } from "@/lib/page-metadata";
import { ogImage } from "@/lib/seo";
import { getCategories, getProducts } from "@/lib/simcard";

type Props = { params: Promise<{ locale: string; category: string }> };

const loadCategories = cache(getCategories);

// Built and cached on first visit (see the layout).
export function generateStaticParams() {
  return [];
}

export async function generateMetadata(props: Props) {
  const { locale, category } = await props.params;
  const [t, categories, products] = await Promise.all([
    getTranslations({ locale, namespace: "Shop" }),
    loadCategories(locale),
    getProducts(locale, category),
  ]);
  const name = categories.find((c) => c.key === category)?.name;
  if (!name) return {};
  return pageMetadata({
    locale,
    path: `/san-pham/${category}`,
    title: name,
    // Electricity has no list price.
    description:
      (await describeProducts(locale, name, products)) ?? t("denkiDesc"),
    image: ogImage(category),
  });
}

export default async function CategoryPage(props: Props) {
  const { locale, category } = await props.params;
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
      <CategoryRail categories={categories} current={category} />
      {category === "fixed_broadband" && products.length > 0 && (
        <div className="mt-7">
          <FibreCheck
            providers={products.map(({ id, name }) => ({ id, name }))}
          />
        </div>
      )}
      <ProductBrowser products={products} isSim={isSim} />
    </section>
  );
}
