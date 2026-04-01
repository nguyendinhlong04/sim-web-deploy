"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { ChevronRight, Sparkles, LayoutGrid } from "lucide-react";
import CatalogProductCard from "@/components/products/CatalogProductCard";

type Category = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  productCount: number;
};

type Product = {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  condition: string | null;
  originalPrice: number;
  salePrice: number | null;
  discount: number | null;
  rating: number;
  ratingCount: number;
  imageUrl: string | null;
  category: { slug: string; name: string };
};

export default function ProductCatalogPage() {
  const locale = useLocale();
  const t = useTranslations("Products");
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [categoryProducts, setCategoryProducts] = useState<
    Record<string, Product[]>
  >({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [catRes, prodRes] = await Promise.all([
        fetch(`/api/categories?locale=${locale}`),
        fetch(`/api/products?locale=${locale}&limit=8&sort=popular&brands=false`),
      ]);
      const catData = await catRes.json();
      const prodData = await prodRes.json();
      const cats: Category[] = catData.items || [];
      setCategories(cats);
      setFeatured(prodData.items || []);

      if (cats.length > 0) {
        const slugs = cats.map((c) => c.slug).join(",");
        const groupRes = await fetch(
          `/api/products/by-category?locale=${locale}&slugs=${encodeURIComponent(slugs)}&limit=4`
        );
        const groupData = await groupRes.json();
        setCategoryProducts(groupData.groups || {});
      }

      setLoading(false);
    }
    load();
  }, [locale]);

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="h-32 animate-pulse rounded-2xl bg-gray-100" />
        <div className="flex gap-2.5">
          {[...Array(7)].map((_, i) => (
            <div key={i} className="h-[100px] w-[100px] flex-shrink-0 animate-pulse rounded-2xl bg-gray-100 sm:h-[128px] sm:w-[128px]" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-gray-100" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Hero banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-red-500 via-red-600 to-orange-500 px-6 py-10 text-white md:px-10 md:py-14">
        <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/10" />
        <div className="absolute -bottom-12 -left-12 h-56 w-56 rounded-full bg-white/5" />
        <div className="relative">
          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-2 max-w-lg text-sm text-white/80 md:text-base">
            {t("catalogSubtitle")}
          </p>
        </div>
      </section>

      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm text-gray-400">
        <Link href={`/${locale}`} className="transition hover:text-red-500">
          {t("home")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-gray-900">{t("title")}</span>
      </nav>

      {/* Category Grid */}
      {categories.length > 0 && (
        <section>
          <div className="mb-3 flex items-center gap-2">
            <LayoutGrid className="h-4 w-4 text-red-500" />
            <h2 className="text-sm font-bold text-gray-900">
              {t("allCategories")}
            </h2>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-none md:flex-wrap">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/${locale}/san-pham/${cat.slug}`}
                className="group flex h-[100px] w-[100px] flex-shrink-0 flex-col items-center justify-center rounded-2xl bg-gray-50 pt-1 transition-all duration-200 hover:bg-red-50 hover:shadow-md sm:h-[128px] sm:w-[128px]"
              >
                {cat.imageUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="mb-1.5 h-12 w-12 rounded-lg object-cover transition-transform group-hover:scale-110 sm:h-16 sm:w-16"
                  />
                ) : (
                  <div className="mb-1.5 flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-red-50 to-orange-50 sm:h-16 sm:w-16">
                    <LayoutGrid className="h-5 w-5 text-red-400 sm:h-6 sm:w-6" />
                  </div>
                )}
                <span className="max-w-[90px] text-center text-[11px] font-medium leading-tight text-gray-700 transition-colors group-hover:text-red-600 sm:max-w-[116px] sm:text-xs">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products */}
      {featured.length > 0 && (
        <section>
          <div className="mb-5 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-red-500" />
            <h2 className="text-lg font-bold text-gray-900">
              {t("featuredProducts")}
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {featured.map((p) => (
              <CatalogProductCard
                key={p.id}
                {...p}
                categorySlug={p.category.slug}
                locale={locale}
              />
            ))}
          </div>
        </section>
      )}

      {/* Per-category sections */}
      {categories.map((cat) => {
        const items = categoryProducts[cat.slug];
        if (!items || items.length === 0) return null;
        return (
          <section key={cat.id}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">{cat.name}</h2>
              <Link
                href={`/${locale}/san-pham/${cat.slug}`}
                className="flex items-center gap-1 text-sm font-medium text-red-600 transition hover:text-red-700"
              >
                {t("viewAll")}
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {items.map((p) => (
                <CatalogProductCard
                  key={p.id}
                  {...p}
                  categorySlug={p.category.slug}
                  locale={locale}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

