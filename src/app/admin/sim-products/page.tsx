"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";
import Toggle from "@/components/admin/Toggle";

const GROUPS = ["", "POCKET", "DATA", "DATA_VOICE", "HOME_WIFI"] as const;
const PROVIDERS = ["", "SOFTBANK", "DOCOMO", "RAKUTEN", "AU", "UQ"] as const;
const GROUP_LABELS: Record<string, string> = {
  "": "All Groups",
  POCKET: "Pocket WiFi",
  DATA: "Data Only",
  DATA_VOICE: "Data + Voice",
  HOME_WIFI: "Home Wifi",
};
const PROVIDER_LABELS: Record<string, string> = {
  "": "All Providers",
  SOFTBANK: "Softbank",
  DOCOMO: "Docomo",
  RAKUTEN: "Rakuten",
  AU: "Au",
  UQ: "UQ",
};

type Product = {
  id: string;
  slug: string;
  group: string;
  provider: string;
  price: number;
  promoPrice: number | null;
  // Real pricing from SQL Server (enrichWithPricing) — null when unavailable.
  billingRate: number | null;
  promoBillingRate: number | null;
  sellingPrice: number | null;
  promoSellingPrice: number | null;
  status: string;
  sortOrder: number;
  showOnHome: boolean;
  dataCapacity: string;
  validityDays: number;
  translations: { locale: string; name: string; subtitle: string }[];
  media: { url: string; type: string }[];
};

const thCls =
  "px-[18px] py-[13px] font-mono text-[10.5px] font-semibold uppercase tracking-[.05em] text-[#9AA3B2]";
const tdCls = "px-[18px] py-[13px]";
const selectCls =
  "h-[42px] rounded-[11px] border border-[#E2E5EA] bg-white px-3.5 text-[13.5px] text-[#3F4754] focus:border-accent focus:outline-none";

export default function AdminSimProductsPage() {
  const router = useRouter();
  const { t } = useAdminLocale();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterGroup, setFilterGroup] = useState("");
  const [filterProvider, setFilterProvider] = useState("");

  const fetchProducts = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterGroup) params.set("group", filterGroup);
    if (filterProvider) params.set("provider", filterProvider);
    try {
      const res = await fetch(`/api/admin/sim-products?${params}`);
      if (res.status === 401) { router.push("/admin/login"); return; }
      const data = await res.json();
      setProducts(data.items ?? []);
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { fetchProducts(); }, [filterGroup, filterProvider]);

  const getName = (p: Product) => {
    const tr = p.translations.find((tr) => tr.locale === "vi") ?? p.translations[0];
    return tr?.name ?? p.slug;
  };

  const getThumb = (p: Product) => {
    const img = p.media.find((m) => m.type === "IMAGE");
    return img?.url;
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t("simProducts.confirmDelete"))) return;
    await fetch(`/api/admin/sim-products/${id}`, { method: "DELETE" });
    fetchProducts();
  };

  const toggleStatus = async (p: Product) => {
    const newStatus = p.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    await fetch(`/api/admin/sim-products/${p.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    fetchProducts();
  };

  const toggleShowOnHome = async (p: Product) => {
    const next = !p.showOnHome;
    // Optimistic update — avoids a full table reload flash.
    setProducts((prev) =>
      prev.map((x) => (x.id === p.id ? { ...x, showOnHome: next } : x))
    );
    const res = await fetch(`/api/admin/sim-products/${p.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ showOnHome: next }),
    });
    if (!res.ok) {
      // Revert on failure.
      setProducts((prev) =>
        prev.map((x) => (x.id === p.id ? { ...x, showOnHome: p.showOnHome } : x))
      );
    }
  };

  const formatPrice = (n: number) =>
    new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" }).format(n);

  // Price column: main line = real monthly fee, sub line = first-month fee.
  // Both come from SQL Server; when pricing is unreachable show "—", never ¥0.
  const renderPrice = (p: Product) => {
    const monthly = p.promoBillingRate ?? p.billingRate;
    const firstMonth = p.promoSellingPrice ?? p.sellingPrice;
    if (monthly == null && firstMonth == null) {
      return <div className="font-mono text-[13.5px] text-[#A6AEBB]">—</div>;
    }
    return (
      <>
        {monthly != null && (
          <div className="text-[13.5px] font-semibold text-[#0E1116]">
            {formatPrice(monthly)}
          </div>
        )}
        {firstMonth != null && (
          <div className="mt-0.5 font-mono text-[11px] text-ok">
            {formatPrice(firstMonth)} ({t("simProducts.firstMonth")})
          </div>
        )}
      </>
    );
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-[-.02em] text-[#0E1116]">
          {t("simProducts.title")}
        </h1>
        <Link
          href="/admin/sim-products/new"
          className="flex items-center gap-2 rounded-[11px] bg-accent px-[18px] py-[11px] text-[13.5px] font-semibold text-white transition-colors hover:bg-accent-dark"
        >
          <Plus size={15} strokeWidth={2.2} />
          {t("simProducts.addProduct")}
        </Link>
      </div>

      {/* Filters */}
      <div className="mt-[22px] flex flex-wrap gap-[11px]">
        <select
          className={selectCls}
          value={filterGroup}
          onChange={(e) => setFilterGroup(e.target.value)}
        >
          {GROUPS.map((g) => (
            <option key={g} value={g}>{g === "" ? t("simProducts.allGroups") : GROUP_LABELS[g]}</option>
          ))}
        </select>
        <select
          className={selectCls}
          value={filterProvider}
          onChange={(e) => setFilterProvider(e.target.value)}
        >
          {PROVIDERS.map((p) => (
            <option key={p} value={p}>{p === "" ? t("simProducts.allProviders") : PROVIDER_LABELS[p]}</option>
          ))}
        </select>
      </div>

      {/* Product Table */}
      {loading ? (
        <p className="mt-5 text-[13.5px] text-ink-3">{t("common.loading")}</p>
      ) : products.length === 0 ? (
        <div className="mt-5 rounded-[18px] border border-dashed border-[#D8DCE3] bg-white py-16 text-center text-[13.5px] text-ink-3">
          {t("simProducts.noProducts")}
        </div>
      ) : (
        <div className="mt-5 overflow-hidden rounded-[18px] border border-[#ECEEF2] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#ECEEF2] bg-[#FAFBFC]">
                  <th className={thCls}>{t("simProducts.product")}</th>
                  <th className={thCls}>{t("simProducts.group")}</th>
                  <th className={thCls}>{t("simProducts.provider")}</th>
                  <th className={thCls}>{t("simProducts.price")}</th>
                  <th className={thCls}>{t("simProducts.status")}</th>
                  <th className={`${thCls} text-center`}>{t("simProducts.homepage")}</th>
                  <th className={`${thCls} text-right`}>{t("simProducts.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr
                    key={p.id}
                    className="border-t border-[#F2F3F6] transition-colors hover:bg-[#FAFBFC]"
                  >
                    <td className={tdCls}>
                      <div className="flex items-center gap-3">
                        {getThumb(p) ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={getThumb(p)}
                            alt=""
                            className="h-10 w-10 shrink-0 rounded-[11px] object-cover"
                          />
                        ) : (
                          <div className="h-10 w-10 shrink-0 rounded-[11px] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_7px,#F7F9FC_7px_14px)]" />
                        )}
                        <div>
                          <div className="text-[13.5px] font-semibold text-[#0E1116]">
                            {getName(p)}
                          </div>
                          <div className="mt-0.5 text-[11.5px] text-[#9AA3B2]">
                            {p.dataCapacity} · {p.validityDays}d
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className={tdCls}>
                      <span className="rounded-md bg-[#EFF6FF] px-2 py-[3px] font-mono text-[10.5px] font-semibold uppercase text-accent">
                        {GROUP_LABELS[p.group] ?? p.group}
                      </span>
                    </td>
                    <td className={tdCls}>
                      <span className="rounded-md bg-[#F4EFFE] px-2 py-[3px] font-mono text-[10.5px] font-semibold uppercase text-[#7C4FD1]">
                        {PROVIDER_LABELS[p.provider] ?? p.provider}
                      </span>
                    </td>
                    <td className={tdCls}>{renderPrice(p)}</td>
                    <td className={tdCls}>
                      <button
                        type="button"
                        onClick={() => toggleStatus(p)}
                        className={`cursor-pointer rounded-badge px-[9px] py-[3px] font-mono text-[10px] font-semibold ${
                          p.status === "PUBLISHED"
                            ? "bg-[#EAFBF2] text-ok"
                            : "bg-[#FFF8E8] text-warn"
                        }`}
                      >
                        {p.status}
                      </button>
                    </td>
                    <td className={tdCls}>
                      <div className="flex justify-center">
                        <Toggle
                          checked={p.showOnHome}
                          onChange={() => toggleShowOnHome(p)}
                          aria-label={t("simProducts.homepage")}
                        />
                      </div>
                    </td>
                    <td className={tdCls}>
                      <div className="flex items-center justify-end gap-[7px]">
                        <Link
                          href={`/admin/sim-products/${p.id}`}
                          className="rounded-[9px] border border-[#E6E9EE] px-3 py-1.5 text-xs font-semibold text-[#3F4754] transition-colors hover:bg-[#F5F6F9]"
                        >
                          {t("common.edit")}
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id)}
                          className="rounded-[9px] border border-[#FADADA] px-3 py-1.5 text-xs font-semibold text-danger transition-colors hover:bg-[#FDECEC]"
                        >
                          {t("common.delete")}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
