"use client";

import { useEffect, useState, useCallback } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ChevronRight, ChevronDown, SlidersHorizontal, X } from "lucide-react";
import CatalogProductCard from "@/components/products/CatalogProductCard";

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

const CONDITION_KEYS = [
  { value: "", key: "conditionAll" },
  { value: "CU_DEP", key: "conditionCuDep" },
  { value: "TRAY_XUOC", key: "conditionTrayXuoc" },
  { value: "XUOC_CAN", key: "conditionXuocCan" },
  { value: "DA_KICH_HOAT", key: "conditionDaKichHoat" },
  { value: "DOI_BAO_HANH", key: "conditionDoiBaoHanh" },
] as const;

const SORT_KEYS = [
  { value: "popular", key: "sortPopular" },
  { value: "newest", key: "sortNewest" },
  { value: "priceAsc", key: "sortPriceAsc" },
  { value: "priceDesc", key: "sortPriceDesc" },
] as const;

export default function CategoryListingPage() {
  const locale = useLocale();
  const t = useTranslations("Products");
  const params = useParams();
  const categorySlug = params.categorySlug as string;

  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [categoryName, setCategoryName] = useState("");

  const [brand, setBrand] = useState("");
  const [condition, setCondition] = useState("");
  const [sort, setSort] = useState("popular");
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const load = useCallback(
    async (pageNum: number, append = false) => {
      if (append) setLoadingMore(true);
      else setLoading(true);

      const qp = new URLSearchParams({
        locale,
        categorySlug,
        page: String(pageNum),
        limit: "20",
        sort,
      });
      if (brand) qp.set("brand", brand);
      if (condition) qp.set("condition", condition);

      const res = await fetch(`/api/products?${qp}`);
      const data = await res.json();

      if (append) {
        setProducts((prev) => [...prev, ...(data.items || [])]);
      } else {
        setProducts(data.items || []);
      }

      setBrands(data.brands || []);
      setTotal(data.total || 0);
      setHasMore(pageNum < (data.totalPages || 1));
      if (data.items?.[0]?.category?.name) {
        setCategoryName(data.items[0].category.name);
      }
      setLoading(false);
      setLoadingMore(false);
    },
    [locale, categorySlug, sort, brand, condition],
  );

  useEffect(() => {
    setPage(1);
    load(1);
  }, [load]);

  useEffect(() => {
    fetch(`/api/categories?locale=${locale}`)
      .then((r) => r.json())
      .then((d) => {
        const cat = (d.items || []).find(
          (c: { slug: string }) => c.slug === categorySlug,
        );
        if (cat) setCategoryName(cat.name);
      });
  }, [locale, categorySlug]);

  function handleLoadMore() {
    const next = page + 1;
    setPage(next);
    load(next, true);
  }

  const activeFilterCount = (brand ? 1 : 0) + (condition ? 1 : 0);

  function clearFilters() {
    setBrand("");
    setCondition("");
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm text-gray-400">
        <Link href={`/${locale}`} className="transition hover:text-red-500">
          {t("home")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          href={`/${locale}/san-pham`}
          className="transition hover:text-red-500"
        >
          {t("title")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-gray-900">
          {categoryName || categorySlug}
        </span>
      </nav>

      {/* Page title */}
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 md:text-3xl">
          {categoryName || categorySlug}
        </h1>
        {total > 0 && (
          <p className="mt-1 text-sm text-gray-400">
            {total} {t("products")}
          </p>
        )}
      </div>

      {/* Brand chips */}
      {brands.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setBrand("")}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-all ${
              !brand
                ? "bg-red-500 text-white shadow-sm"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {t("allBrands")}
          </button>
          {brands.map((b) => (
            <button
              key={b}
              onClick={() => setBrand(brand === b ? "" : b)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-all ${
                brand === b
                  ? "bg-red-500 text-white shadow-sm"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      )}

      {/* Filter toolbar */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl bg-gray-50 p-2.5">
        {/* Mobile filter toggle */}
        <button
          onClick={() => setShowMobileFilters(!showMobileFilters)}
          className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 md:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" />
          {t("filters")}
          {activeFilterCount > 0 && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
              {activeFilterCount}
            </span>
          )}
        </button>

        {/* Desktop condition chips */}
        <div className="hidden flex-wrap gap-1.5 md:flex">
          {CONDITION_KEYS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setCondition(opt.value)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${
                condition === opt.value
                  ? "bg-red-500 text-white shadow-sm"
                  : "bg-white text-gray-600 hover:bg-gray-100"
              }`}
            >
              {t(opt.key)}
            </button>
          ))}
        </div>

        {/* Active filters indicator + clear */}
        {activeFilterCount > 0 && (
          <button
            onClick={clearFilters}
            className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm text-gray-500 transition hover:text-red-500"
          >
            <X className="h-3.5 w-3.5" />
            {t("clearFilters")}
          </button>
        )}

        {/* Sort dropdown - pushed right */}
        <div className="relative ml-auto">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="cursor-pointer appearance-none rounded-lg border border-gray-200 bg-white py-2 pl-3 pr-8 text-sm font-medium text-gray-700 transition hover:border-gray-300"
          >
            {SORT_KEYS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {t(opt.key)}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        </div>
      </div>

      {/* Mobile filter panel */}
      {showMobileFilters && (
        <div className="space-y-3 rounded-xl border border-gray-100 bg-white p-4 md:hidden">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
              {t("condition")}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {CONDITION_KEYS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setCondition(opt.value)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${
                    condition === opt.value
                      ? "bg-red-500 text-white"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {t(opt.key)}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-gray-100" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-gray-200 py-20 text-center">
          <div className="mb-3 text-4xl">🔍</div>
          <p className="text-base font-medium text-gray-900">
            {t("noProducts")}
          </p>
          <p className="mt-1 text-sm text-gray-400">
            {t("noProductsHint")}
          </p>
          {activeFilterCount > 0 && (
            <button
              onClick={clearFilters}
              className="mt-4 rounded-lg bg-red-500 px-5 py-2 text-sm font-medium text-white transition hover:bg-red-600"
            >
              {t("clearFilters")}
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {products.map((p) => (
              <CatalogProductCard
                key={p.id}
                {...p}
                categorySlug={categorySlug}
                locale={locale}
              />
            ))}
          </div>

          {/* Load more */}
          {hasMore && (
            <div className="flex justify-center pt-4">
              <button
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="rounded-xl border border-gray-200 bg-white px-8 py-3 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-50"
              >
                {loadingMore ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-red-500" />
                    {t("loading")}
                  </span>
                ) : (
                  <>
                    {t("loadMore")} ({total - products.length} {t("products")})
                  </>
                )}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
