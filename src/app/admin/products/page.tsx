"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Plus, Pencil, Trash2, Package, Search } from "lucide-react";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";
import Toggle from "@/components/admin/Toggle";

type Product = {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  condition: string | null;
  originalPrice: number;
  salePrice: number | null;
  status: string;
  sortOrder: number;
  showOnHome: boolean;
  category: { id: string; name: string };
  translations: { locale: string; name: string }[];
  media: { url: string }[];
  _count: { variants: number };
};

type Category = {
  id: string;
  name: string;
  translations: { locale: string; name: string }[];
};

function formatPrice(n: number) {
  return new Intl.NumberFormat("ja-JP", {
    style: "currency",
    currency: "JPY",
  }).format(n);
}

const thCls =
  "px-[18px] py-[13px] font-mono text-[10.5px] font-semibold uppercase tracking-[.05em] text-[#9AA3B2]";
const tdCls = "px-[18px] py-[13px]";
const selectCls =
  "h-[42px] rounded-[11px] border border-[#E2E5EA] bg-white px-3.5 text-[13.5px] text-[#3F4754] focus:border-accent focus:outline-none";

export default function AdminProductsPage() {
  const { t } = useAdminLocale();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState("");

  const CONDITIONS: Record<string, string> = {
    CU_DEP: t("productEdit.conditionCuDep"),
    TRAY_XUOC: t("productEdit.conditionTrayXuoc"),
    XUOC_CAN: t("productEdit.conditionXuocCan"),
    DA_KICH_HOAT: t("productEdit.conditionDaKichHoat"),
    DOI_BAO_HANH: t("productEdit.conditionDoiBaoHanh"),
  };

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterCategory) params.set("categoryId", filterCategory);
    if (filterStatus) params.set("status", filterStatus);
    if (search) params.set("search", search);

    const [prodRes, catRes] = await Promise.all([
      fetch(`/api/admin/products?${params}`),
      fetch("/api/admin/categories"),
    ]);
    const prodData = await prodRes.json();
    const catData = await catRes.json();
    setProducts(prodData.items || []);
    setCategories(catData.items || []);
    setLoading(false);
  }, [filterCategory, filterStatus, search]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete(id: string) {
    if (!confirm(t("products.confirmDelete"))) return;
    await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    load();
  }

  async function toggleShowOnHome(p: Product) {
    const next = !p.showOnHome;
    // Optimistic update — avoids a full table reload flash.
    setProducts((prev) =>
      prev.map((x) => (x.id === p.id ? { ...x, showOnHome: next } : x)),
    );
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ showOnHome: next }),
    });
    if (!res.ok) {
      // Revert on failure.
      setProducts((prev) =>
        prev.map((x) => (x.id === p.id ? { ...x, showOnHome: p.showOnHome } : x)),
      );
    }
  }

  function discount(orig: number, sale: number | null) {
    if (!sale || sale >= orig) return null;
    return Math.round(((orig - sale) / orig) * 100);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-.02em] text-[#0E1116]">
            {t("products.title")}
          </h1>
          <p className="mt-1.5 text-[13.5px] text-ink-3">
            {t("products.manageProducts")} ({products.length})
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="flex items-center gap-2 rounded-[11px] bg-accent px-[18px] py-[11px] text-[13.5px] font-semibold text-white transition-colors hover:bg-accent-dark"
        >
          <Plus size={15} strokeWidth={2.2} />
          {t("products.addProduct")}
        </Link>
      </div>

      {/* Filters */}
      <div className="mt-[22px] flex flex-wrap gap-[11px]">
        <div className="relative w-full sm:w-[280px]">
          <Search
            size={15}
            strokeWidth={2}
            className="absolute left-[13px] top-1/2 -translate-y-1/2 text-[#9AA3B2]"
          />
          <input
            className="h-[42px] w-full rounded-[11px] border border-[#E2E5EA] bg-white pl-9 pr-3.5 text-[13.5px] focus:border-accent focus:outline-none"
            placeholder={t("products.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className={selectCls}
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
        >
          <option value="">{t("products.allCategories")}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.translations.find((tr) => tr.locale === "vi")?.name || c.name}
            </option>
          ))}
        </select>
        <select
          className={selectCls}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="">{t("products.allStatus")}</option>
          <option value="DRAFT">DRAFT</option>
          <option value="PUBLISHED">PUBLISHED</option>
        </select>
      </div>

      {loading ? (
        <p className="mt-5 text-[13.5px] text-ink-3">{t("common.loading")}</p>
      ) : products.length === 0 ? (
        <div className="mt-5 rounded-[18px] border border-dashed border-[#D8DCE3] bg-white py-16 text-center">
          <Package className="mx-auto h-10 w-10 text-ink-3" strokeWidth={1.6} />
          <p className="mt-2 text-[13.5px] text-ink-3">{t("products.noProducts")}</p>
        </div>
      ) : (
        <div className="mt-5 overflow-hidden rounded-[18px] border border-[#ECEEF2] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#ECEEF2] bg-[#FAFBFC]">
                  <th className={thCls}>{t("products.product")}</th>
                  <th className={thCls}>{t("products.category")}</th>
                  <th className={thCls}>{t("products.condition")}</th>
                  <th className={thCls}>{t("products.tablePrice")}</th>
                  <th className={thCls}>{t("products.tableStatus")}</th>
                  <th className={`${thCls} text-center`}>{t("products.tableHome")}</th>
                  <th className={`${thCls} text-right`}>{t("products.tableActions")}</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const vi = p.translations.find((tr) => tr.locale === "vi");
                  const disc = discount(p.originalPrice, p.salePrice);
                  const catVi = categories
                    .find((c) => c.id === p.category.id)
                    ?.translations.find((tr) => tr.locale === "vi");
                  return (
                    <tr
                      key={p.id}
                      className="border-t border-[#F2F3F6] transition-colors hover:bg-[#FAFBFC]"
                    >
                      <td className={tdCls}>
                        <div className="flex items-center gap-3">
                          {p.media[0] ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={p.media[0].url}
                              alt=""
                              className="h-10 w-10 shrink-0 rounded-[11px] object-cover"
                            />
                          ) : (
                            <div className="h-10 w-10 shrink-0 rounded-[11px] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_7px,#F7F9FC_7px_14px)]" />
                          )}
                          <div>
                            <p className="text-[13.5px] font-semibold text-[#0E1116]">
                              {vi?.name || p.name}
                            </p>
                            {p.brand && (
                              <p className="mt-0.5 text-[11.5px] text-[#9AA3B2]">
                                {p.brand}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className={`${tdCls} text-[13px] text-ink-2`}>
                        {catVi?.name || p.category.name}
                      </td>
                      <td className={tdCls}>
                        {p.condition && (
                          <span className="rounded-md bg-[#FFF6E8] px-2 py-[3px] font-mono text-[10.5px] font-semibold uppercase text-warn">
                            {CONDITIONS[p.condition] || p.condition}
                          </span>
                        )}
                      </td>
                      <td className={tdCls}>
                        <div className="flex flex-wrap items-baseline gap-[7px]">
                          <span className="text-[13.5px] font-semibold text-[#0E1116]">
                            {formatPrice(p.salePrice ?? p.originalPrice)}
                          </span>
                          {disc && (
                            <>
                              <span className="text-[11px] text-[#A6AEBB] line-through">
                                {formatPrice(p.originalPrice)}
                              </span>
                              <span className="font-mono text-[10.5px] font-semibold text-danger">
                                -{disc}%
                              </span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className={tdCls}>
                        <span
                          className={`rounded-badge px-[9px] py-[3px] font-mono text-[10px] font-semibold ${
                            p.status === "PUBLISHED"
                              ? "bg-[#EAFBF2] text-ok"
                              : "bg-[#F2F4F7] text-ink-3"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className={tdCls}>
                        <div className="flex justify-center">
                          <Toggle
                            checked={p.showOnHome}
                            onChange={() => toggleShowOnHome(p)}
                            aria-label={t("products.tableHome")}
                          />
                        </div>
                      </td>
                      <td className={tdCls}>
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/admin/products/${p.id}`}
                            className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] text-ink-3 transition-colors hover:bg-[#F2F4F7] hover:text-accent"
                          >
                            <Pencil size={15} strokeWidth={1.8} />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(p.id)}
                            className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] text-ink-3 transition-colors hover:bg-[#FDECEC] hover:text-danger"
                          >
                            <Trash2 size={15} strokeWidth={1.8} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
