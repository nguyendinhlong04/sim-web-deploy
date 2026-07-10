"use client";

import { useState, useCallback } from "react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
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

type Props = {
  categorySlug: string;
  initialCategoryName: string;
  initialProducts: Product[];
  initialBrands: string[];
  initialTotal: number;
  initialTotalPages: number;
};

export default function CategoryListingContent({
  categorySlug,
  initialCategoryName,
  initialProducts,
  initialBrands,
  initialTotal,
  initialTotalPages,
}: Props) {
  const locale = useLocale();
  const t = useTranslations("Products");

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [brands, setBrands] = useState<string[]>(initialBrands);
  const [total, setTotal] = useState(initialTotal);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(1 < initialTotalPages);
  const [categoryName] = useState(initialCategoryName);

  const [brand, setBrand] = useState("");
  const [condition, setCondition] = useState("");
  const [sort, setSort] = useState("popular");
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const load = useCallback(
    async (pageNum: number, append = false, overrideSort?: string, overrideBrand?: string, overrideCondition?: string) => {
      if (append) setLoadingMore(true);
      else setLoading(true);

      const qp = new URLSearchParams({
        locale,
        categorySlug,
        page: String(pageNum),
        limit: "20",
        sort: overrideSort ?? sort,
      });
      const b = overrideBrand ?? brand;
      const c = overrideCondition ?? condition;
      if (b) qp.set("brand", b);
      if (c) qp.set("condition", c);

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
      setLoading(false);
      setLoadingMore(false);
    },
    [locale, categorySlug, sort, brand, condition],
  );

  function handleSortChange(newSort: string) {
    setSort(newSort);
    setPage(1);
    load(1, false, newSort);
  }

  function handleBrandChange(newBrand: string) {
    const b = brand === newBrand ? "" : newBrand;
    setBrand(b);
    setPage(1);
    load(1, false, undefined, b);
  }

  function handleConditionChange(newCondition: string) {
    setCondition(newCondition);
    setPage(1);
    load(1, false, undefined, undefined, newCondition);
  }

  function handleLoadMore() {
    const next = page + 1;
    setPage(next);
    load(next, true);
  }

  const activeFilterCount = (brand ? 1 : 0) + (condition ? 1 : 0);

  function clearFilters() {
    setBrand("");
    setCondition("");
    setPage(1);
    load(1, false, undefined, "", "");
  }

  const brandChip = (active: boolean) =>
    `rounded-[9px] px-3 py-[7px] text-[12.5px] transition ${
      active
        ? "bg-accent font-semibold text-white"
        : "bg-[#F2F4F7] font-medium text-ink-2 hover:bg-[#E9ECF1]"
    }`;

  return (
    <div>
      <nav className="flex items-center gap-2 font-mono text-[11.5px] text-[#A6AEBB]">
        <Link href={`/${locale}`} className="transition hover:text-ink-2">{t("home")}</Link>
        <span>/</span>
        <Link href={`/${locale}/san-pham`} className="transition hover:text-ink-2">{t("title")}</Link>
        <span>/</span>
        <span className="line-clamp-1 text-ink-2">{categoryName || categorySlug}</span>
      </nav>

      <div className="mt-5">
        <div className="font-mono text-xs uppercase tracking-[.16em] text-accent">{t("title")}</div>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-.03em] text-ink md:text-[40px] md:leading-[1.15]">{categoryName || categorySlug}</h1>
      </div>

      <div className="mt-9 lg:grid lg:grid-cols-[248px_1fr] lg:items-start lg:gap-10">
        {/* Sidebar filters (desktop) */}
        <aside className="sticky top-24 hidden flex-col gap-[26px] lg:flex">
          {brands.length > 0 && (
            <>
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[.12em] text-[#9AA3B2]">{t("filterBrand")}</div>
                <div className="mt-3.5 flex flex-wrap gap-[7px]">
                  <button onClick={() => handleBrandChange("")} className={brandChip(!brand)}>{t("allBrands")}</button>
                  {brands.map((b) => (
                    <button key={b} onClick={() => handleBrandChange(b)} className={brandChip(brand === b)}>{b}</button>
                  ))}
                </div>
              </div>
              <div className="h-px bg-line-soft" />
            </>
          )}

          <div>
            <div className="font-mono text-[11px] uppercase tracking-[.12em] text-[#9AA3B2]">{t("condition")}</div>
            <div className="mt-3.5 flex flex-col gap-[3px]">
              {CONDITION_KEYS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => handleConditionChange(opt.value)}
                  className={`flex items-center gap-2.5 rounded-[10px] px-2.5 py-[9px] text-left text-sm transition ${
                    condition === opt.value
                      ? "bg-accent/[.07] font-semibold text-accent"
                      : "font-medium text-ink-2 hover:bg-[#F4F5F8]"
                  }`}
                >
                  <span
                    className={`h-2 w-2 flex-shrink-0 rounded-full ${
                      condition === opt.value ? "bg-accent" : "border-[1.6px] border-[#CBD2DD]"
                    }`}
                  />
                  {t(opt.key)}
                </button>
              ))}
            </div>
          </div>

          <div className="h-px bg-line-soft" />

          <div className="rounded-[18px] border border-accent/[.14] bg-accent/5 p-[18px]">
            <div className="font-mono text-[9.5px] uppercase tracking-[.08em] text-accent">{t("helpEyebrow")}</div>
            <h3 className="mt-2 text-[15px] font-semibold leading-[1.35] text-ink">{t("helpTitle")}</h3>
          </div>
        </aside>

        {/* Main column */}
        <div className="mt-8 lg:mt-0">
          <div className="flex flex-wrap items-center gap-3 border-b border-line-soft pb-5">
            <span className="font-mono text-[13px] text-ink-2">{total} {t("products")}</span>
            {activeFilterCount > 0 && (
              <button onClick={clearFilters} className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-3 transition hover:text-danger">
                <X className="h-3.5 w-3.5" strokeWidth={1.6} />{t("clearFilters")}
              </button>
            )}
            <div className="ml-auto flex items-center gap-2">
              <button onClick={() => setShowMobileFilters(!showMobileFilters)} className="inline-flex items-center gap-1.5 rounded-[11px] border border-line bg-white px-3.5 py-2 text-[13.5px] font-semibold text-ink transition hover:border-ink lg:hidden">
                <SlidersHorizontal className="h-4 w-4" strokeWidth={1.6} />
                {t("filters")}
                {activeFilterCount > 0 && (
                  <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-accent font-mono text-[10px] font-semibold text-white">{activeFilterCount}</span>
                )}
              </button>
              <div className="relative">
                <select value={sort} onChange={(e) => handleSortChange(e.target.value)} className="cursor-pointer appearance-none rounded-[11px] border border-line bg-white py-2 pl-3.5 pr-8 text-[13.5px] font-semibold text-ink transition hover:border-ink">
                  {SORT_KEYS.map((opt) => (<option key={opt.value} value={opt.value}>{t(opt.key)}</option>))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-[13px] w-[13px] -translate-y-1/2 text-[#9AA3B2]" strokeWidth={2} />
              </div>
            </div>
          </div>

          {showMobileFilters && (
            <div className="mt-4 space-y-5 rounded-[18px] border border-[#ECEEF2] bg-white p-4 lg:hidden">
              {brands.length > 0 && (
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[.12em] text-[#9AA3B2]">{t("filterBrand")}</p>
                  <div className="mt-2.5 flex flex-wrap gap-[7px]">
                    <button onClick={() => handleBrandChange("")} className={brandChip(!brand)}>{t("allBrands")}</button>
                    {brands.map((b) => (
                      <button key={b} onClick={() => handleBrandChange(b)} className={brandChip(brand === b)}>{b}</button>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[.12em] text-[#9AA3B2]">{t("condition")}</p>
                <div className="mt-2.5 flex flex-wrap gap-[7px]">
                  {CONDITION_KEYS.map((opt) => (
                    <button key={opt.value} onClick={() => handleConditionChange(opt.value)} className={brandChip(condition === opt.value)}>{t(opt.key)}</button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {loading ? (
            <div className="mt-[26px] grid grid-cols-2 gap-4 lg:grid-cols-3 lg:gap-[22px]">
              {[...Array(9)].map((_, i) => (<div key={i} className="aspect-[3/4] animate-pulse rounded-[20px] bg-[#F1F4F8]" />))}
            </div>
          ) : products.length === 0 ? (
            <div className="mt-[26px] flex flex-col items-center rounded-[20px] border border-dashed border-line py-20 text-center">
              <p className="text-base font-semibold text-ink">{t("noProducts")}</p>
              <p className="mt-1.5 text-sm text-ink-3">{t("noProductsHint")}</p>
              {activeFilterCount > 0 && (
                <button onClick={clearFilters} className="mt-5 rounded-[12px] bg-accent px-[22px] py-3 text-sm font-semibold text-white transition hover:bg-accent-dark">{t("clearFilters")}</button>
              )}
            </div>
          ) : (
            <>
              <div className="mt-[26px] grid grid-cols-2 gap-4 lg:grid-cols-3 lg:gap-[22px]">
                {products.map((p) => (<CatalogProductCard key={p.id} {...p} categorySlug={categorySlug} locale={locale} />))}
              </div>
              {hasMore && (
                <div className="mt-8 flex justify-center">
                  <button onClick={handleLoadMore} disabled={loadingMore} className="inline-flex items-center justify-center rounded-[13px] border border-[#E2E5EA] bg-white px-8 py-3.5 text-[14.5px] font-semibold text-ink transition hover:border-ink disabled:opacity-50">
                    {loadingMore ? (
                      <span className="flex items-center gap-2"><span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-accent" />{t("loading")}</span>
                    ) : (<>{t("loadMore")} ({total - products.length} {t("products")})</>)}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
