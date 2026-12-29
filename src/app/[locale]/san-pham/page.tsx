import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ChevronRight } from "lucide-react";
import PageHeading from "@/components/shop/PageHeading";
import { categoryIcon } from "@/components/shop/category-icons";
import ProductGrid from "@/components/shop/ProductGrid";
import RefreshIfStale from "@/components/shop/RefreshIfStale";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { pageMetadata } from "@/lib/page-metadata";
import { categoryPath } from "@/lib/format";
import { getCategories, getProducts } from "@/lib/simcard";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata(props: Props) {
  const { locale } = await props.params;
  const [shop, categories] = await Promise.all([
    getTranslations({ locale, namespace: "Shop" }),
    getCategories(locale),
  ]);
  return pageMetadata({
    locale,
    path: "/san-pham",
    title: shop("allProducts"),
    description: categories.map((c) => c.name).join(", "),
  });
}

export default async function ProductsPage(props: Props) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const [t, shop, allCategories, products] = await Promise.all([
    getTranslations({ locale, namespace: "Products" }),
    getTranslations({ locale, namespace: "Shop" }),
    getCategories(locale),
    getProducts(locale),
  ]);
  const categories = allCategories.filter((c) => c.productCount > 0);

  return (
    <div className="space-y-12">
      <RefreshIfStale renderedAt={Date.now()} />
      <div>
        <Breadcrumb
          items={[
            { label: t("home"), href: `/${locale}` },
            { label: t("title") },
          ]}
        />
        <div className="mt-5">
          <PageHeading
            eyebrow={shop("categories")}
            title={shop("allProducts")}
          />
        </div>
        <div className="mt-[30px] grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-4">
          {categories.map((category) => {
            const Icon = categoryIcon(category.key);
            return (
              <Link
                key={category.key}
                href={categoryPath(locale, category.key)}
                prefetch={false}
                className="flex min-w-0 items-center gap-3 rounded-2xl border border-[#E7EBF4] bg-white px-3.5 py-4 transition-all duration-200 hover:-translate-y-[2px] hover:border-accent/40 hover:shadow-[0_14px_28px_-20px_rgba(16,24,40,.3)] sm:px-[18px]"
              >
                <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-accent/[.08] text-accent">
                  <Icon className="h-[21px] w-[21px]" strokeWidth={1.6} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold leading-[1.25] text-ink">
                    {category.name}
                  </span>
                  <span className="mt-[3px] block font-mono text-[10px] text-[#9AA3B2]">
                    {category.productCount}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {categories.map((category) => (
        <section key={category.key}>
          <div className="flex items-center justify-between gap-4 border-b border-line-soft pb-5">
            <h2 className="text-2xl font-semibold tracking-[-.025em] text-ink">
              {category.name}
            </h2>
            <Link
              href={categoryPath(locale, category.key)}
              prefetch={false}
              className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-accent transition hover:text-accent-dark"
            >
              {t("viewAll")}
              <ChevronRight className="h-4 w-4" strokeWidth={2} />
            </Link>
          </div>
          <div className="mt-[26px]">
            <ProductGrid
              products={products
                .filter((p) => p.categoryKey === category.key)
                .slice(0, 4)}
            />
          </div>
        </section>
      ))}
    </div>
  );
}
