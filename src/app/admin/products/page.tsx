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
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t("products.title")}</h1>
          <p className="text-sm text-gray-500">
            {t("products.manageProducts")} ({products.length})
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          {t("products.addProduct")}
        </Link>
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            className="rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
            placeholder={t("products.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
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
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="">{t("products.allStatus")}</option>
          <option value="DRAFT">DRAFT</option>
          <option value="PUBLISHED">PUBLISHED</option>
        </select>
      </div>

      {loading ? (
        <p className="text-gray-500">{t("common.loading")}</p>
      ) : products.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-gray-300 py-16 text-center">
          <Package className="mx-auto h-10 w-10 text-gray-400" />
          <p className="mt-2 text-gray-500">{t("products.noProducts")}</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">{t("products.product")}</th>
                <th className="px-4 py-3">{t("products.category")}</th>
                <th className="px-4 py-3">{t("products.condition")}</th>
                <th className="px-4 py-3">{t("products.tablePrice")}</th>
                <th className="px-4 py-3">{t("products.tableStatus")}</th>
                <th className="px-4 py-3 text-center">{t("products.tableHome")}</th>
                <th className="px-4 py-3 text-right">{t("products.tableActions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {products.map((p) => {
                const vi = p.translations.find((tr) => tr.locale === "vi");
                const disc = discount(p.originalPrice, p.salePrice);
                const catVi = categories
                  .find((c) => c.id === p.category.id)
                  ?.translations.find((tr) => tr.locale === "vi");
                return (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {p.media[0] ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={p.media[0].url}
                            alt=""
                            className="h-10 w-10 rounded object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded bg-gray-100 text-gray-400">
                            <Package className="h-5 w-5" />
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-gray-900">
                            {vi?.name || p.name}
                          </p>
                          {p.brand && (
                            <p className="text-xs text-gray-500">{p.brand}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {catVi?.name || p.category.name}
                    </td>
                    <td className="px-4 py-3">
                      {p.condition && (
                        <span className="rounded bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-700">
                          {CONDITIONS[p.condition] || p.condition}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <span className="font-semibold text-red-600">
                          {formatPrice(p.salePrice ?? p.originalPrice)}
                        </span>
                        {disc && (
                          <>
                            <span className="ml-2 text-xs text-gray-400 line-through">
                              {formatPrice(p.originalPrice)}
                            </span>
                            <span className="ml-1 text-xs font-medium text-red-500">
                              -{disc}%
                            </span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          p.status === "PUBLISHED"
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-center">
                        <Toggle
                          checked={p.showOnHome}
                          onChange={() => toggleShowOnHome(p)}
                          aria-label={t("products.tableHome")}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/products/${p.id}`}
                        className="mr-2 inline-block rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-blue-600"
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <button
                        onClick={() => handleDelete(p.id)}
                        className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
