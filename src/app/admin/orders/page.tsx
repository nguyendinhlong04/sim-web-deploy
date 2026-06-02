"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DELIVERY_TIME_OPTIONS } from "@/lib/pricing-labels";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";
import Pagination from "@/components/admin/Pagination";

const PAGE_SIZE = 30;

const STATUSES = ["", "PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-yellow-50 text-yellow-700 border-yellow-200",
  CONFIRMED: "bg-blue-50 text-blue-700 border-blue-200",
  SHIPPED: "bg-indigo-50 text-indigo-700 border-indigo-200",
  DELIVERED: "bg-green-50 text-green-700 border-green-200",
  CANCELLED: "bg-red-50 text-red-700 border-red-200",
};

const NEXT_STATUS: Record<string, string> = {
  PENDING: "CONFIRMED",
  CONFIRMED: "SHIPPED",
  SHIPPED: "DELIVERED",
};

type OrderItem = {
  id: string;
  productName: string;
  productSlug: string;
  type: "sim" | "product" | null;
  provider: string | null;
  group: string | null;
  quantity: number;
  unitPrice: number;
  monthlyRate: number | null;
  nextBillingDate: string | null;
  imageUrl: string;
  dataCapacity: string | null;
  validityDays: number | null;
  variantId: string | null;
  variantName: string | null;
  originalPrice: number | null;
  condition: string | null;
  brand: string | null;
};

type Order = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  postalCode: string;
  address1: string;
  address2: string;
  deliveryDate: string | null;
  deliveryTime: string | null;
  locale: string;
  status: string;
  notes: string | null;
  totalAmount: number;
  items: OrderItem[];
  createdAt: string;
};

const CONDITION_LABELS: Record<string, string> = {
  CU_DEP: "Cũ Đẹp",
  TRAY_XUOC: "Trầy Xước",
  XUOC_CAN: "Xước Cấn",
  DA_KICH_HOAT: "Đã Kích Hoạt",
  DOI_BAO_HANH: "Đổi Bảo Hành",
};

const formatPrice = (n: number) =>
  new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" }).format(n);

const formatDate = (d: string) =>
  new Date(d).toLocaleDateString("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

const getDeliveryTimeLabel = (val: string | null) => {
  if (!val) return "-";
  return DELIVERY_TIME_OPTIONS.find((o) => o.value === val)?.label ?? val;
};

export default function AdminOrdersPage() {
  const router = useRouter();
  const { t } = useAdminLocale();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Order | null>(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});

  const fetchOrders = async (targetPage = page) => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterStatus) params.set("status", filterStatus);
    if (search.trim()) params.set("search", search.trim());
    params.set("page", String(targetPage));
    params.set("pageSize", String(PAGE_SIZE));
    try {
      const res = await fetch(`/api/admin/orders?${params}`);
      if (res.status === 401) { router.push("/admin/login"); return; }
      const data = await res.json();
      setOrders(data.items ?? []);
      setTotal(data.total ?? 0);
      setStatusCounts(data.statusCounts ?? {});
    } catch { /* ignore */ }
    setLoading(false);
  };

  // Refetch when the filter or page changes. Status buttons reset page to 1.
  useEffect(() => { fetchOrders(page); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [filterStatus, page]);

  const selectStatus = (s: string) => {
    setFilterStatus(s);
    setPage(1);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (page !== 1) setPage(1); // triggers refetch via effect
    else fetchOrders(1);
  };

  const updateStatus = async (order: Order, newStatus: string) => {
    setSaving(true);
    await fetch("/api/admin/orders", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: order.id, status: newStatus }),
    });
    setSaving(false);
    fetchOrders();
    if (selected?.id === order.id) {
      setSelected({ ...order, status: newStatus });
    }
  };

  const saveNotes = async () => {
    if (!selected) return;
    setSaving(true);
    await fetch("/api/admin/orders", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: selected.id, notes: notesDraft }),
    });
    setSaving(false);
    setSelected({ ...selected, notes: notesDraft });
    fetchOrders();
  };

  const openDetail = (order: Order) => {
    setSelected(order);
    setNotesDraft(order.notes ?? "");
  };

  // Counts come from the API (over the full filtered set), not the current
  // page, so the header badges stay accurate with pagination.
  const counts = {
    all: total,
    PENDING: statusCounts.PENDING ?? 0,
    CONFIRMED: statusCounts.CONFIRMED ?? 0,
    SHIPPED: statusCounts.SHIPPED ?? 0,
  };

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">{t("orders.title")}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {t("orders.subtitle")}
          </p>
        </div>
        <div className="flex gap-2 text-xs">
          {counts.PENDING > 0 && (
            <span className="rounded-full bg-yellow-100 px-3 py-1 font-medium text-yellow-800">
              {counts.PENDING} {t("orders.pending")}
            </span>
          )}
          {counts.CONFIRMED > 0 && (
            <span className="rounded-full bg-blue-100 px-3 py-1 font-medium text-blue-800">
              {counts.CONFIRMED} {t("orders.confirmed")}
            </span>
          )}
          {counts.SHIPPED > 0 && (
            <span className="rounded-full bg-indigo-100 px-3 py-1 font-medium text-indigo-800">
              {counts.SHIPPED} {t("orders.shipped")}
            </span>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-md border border-gray-200 bg-white text-sm">
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => selectStatus(s)}
              className={`px-3 py-2 transition first:rounded-l-md last:rounded-r-md ${
                filterStatus === s
                  ? "bg-blue-600 text-white"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              {s || t("common.all")}
            </button>
          ))}
        </div>
        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="text"
            placeholder={t("orders.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
          <button
            type="submit"
            className="rounded-md bg-gray-100 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
          >
            {t("common.search")}
          </button>
        </form>
      </div>

      {/* Table */}
      {loading ? (
        <p className="text-sm text-gray-500">{t("common.loading")}</p>
      ) : orders.length === 0 ? (
        <div className="rounded-md border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
          {t("orders.noOrders")}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">{t("orders.order")}</th>
                <th className="px-4 py-3">{t("orders.customer")}</th>
                <th className="px-4 py-3">{t("orders.items")}</th>
                <th className="px-4 py-3">{t("orders.total")}</th>
                <th className="px-4 py-3">{t("orders.delivery")}</th>
                <th className="px-4 py-3">{t("common.status")}</th>
                <th className="px-4 py-3">{t("orders.date")}</th>
                <th className="px-4 py-3 text-right">{t("common.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map((o) => (
                <tr
                  key={o.id}
                  role="button"
                  tabIndex={0}
                  className="cursor-pointer hover:bg-gray-50"
                  onClick={() => openDetail(o)}
                  onKeyDown={(e) => { if (e.key === "Enter") openDetail(o); }}
                >
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs font-semibold text-indigo-700">
                      {o.orderNumber}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900">{o.customerName}</div>
                    <div className="text-xs text-gray-400">{o.customerPhone}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-600">
                    {o.items.length} product{o.items.length > 1 ? "s" : ""}
                    <span className="text-gray-400"> · </span>
                    {o.items.reduce((s, i) => s + i.quantity, 0)} qty
                  </td>
                  <td className="px-4 py-3 font-medium">{formatPrice(o.totalAmount)}</td>
                  <td className="px-4 py-3 text-xs">
                    <div>{o.deliveryDate ?? "-"}</div>
                    <div className="text-gray-400">{getDeliveryTimeLabel(o.deliveryTime)}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${
                        STATUS_STYLES[o.status] ?? "bg-gray-50 text-gray-700"
                      }`}
                    >
                      {o.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-gray-500">
                    {formatDate(o.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                    {NEXT_STATUS[o.status] && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => updateStatus(o, NEXT_STATUS[o.status])}
                        className="rounded border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                      >
                        → {NEXT_STATUS[o.status]}
                      </button>
                    )}
                    {o.status === "PENDING" && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => updateStatus(o, "CANCELLED")}
                        className="ml-1 rounded border border-red-200 px-3 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        {t("orders.cancelOrder")}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && orders.length > 0 && (
        <Pagination page={page} pageSize={PAGE_SIZE} total={total} onChange={setPage} />
      )}

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 pt-16 pb-8">
          <div
            className="w-full max-w-3xl rounded-xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  {t("orders.orderDetail")} {selected.orderNumber}
                </h2>
                <p className="text-sm text-gray-500">{formatDate(selected.createdAt)}</p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`rounded border px-2.5 py-1 text-xs font-medium ${
                    STATUS_STYLES[selected.status] ?? "bg-gray-50 text-gray-700"
                  }`}
                >
                  {selected.status}
                </span>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="space-y-6 p-6">
              {/* Customer & Shipping */}
              <div className="grid gap-6 sm:grid-cols-2">
                <div className="rounded-lg border border-gray-200 p-4">
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                    {t("orders.customerSection")}
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="text-gray-500">{t("orders.nameLabel")}</span>{" "}
                      <span className="font-medium text-gray-900">{selected.customerName}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">{t("orders.phoneLabel")}</span>{" "}
                      <a href={`tel:${selected.customerPhone}`} className="font-medium text-blue-600">
                        {selected.customerPhone}
                      </a>
                    </div>
                    <div>
                      <span className="text-gray-500">{t("orders.emailLabel")}</span>{" "}
                      <a href={`mailto:${selected.customerEmail}`} className="font-medium text-blue-600">
                        {selected.customerEmail}
                      </a>
                    </div>
                    <div>
                      <span className="text-gray-500">{t("orders.localeLabel")}</span>{" "}
                      <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs font-medium">
                        {selected.locale.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-gray-200 p-4">
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                    {t("orders.shippingSection")}
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="text-gray-500">{t("orders.postalLabel")}</span>{" "}
                      <span className="font-mono font-medium text-gray-900">
                        〒{selected.postalCode.slice(0, 3)}-{selected.postalCode.slice(3)}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500">{t("orders.addressLabel")}</span>{" "}
                      <span className="font-medium text-gray-900">{selected.address1}</span>
                    </div>
                    {selected.address2 && (
                      <div>
                        <span className="text-gray-500">{t("orders.detailLabel")}</span>{" "}
                        <span className="text-gray-900">{selected.address2}</span>
                      </div>
                    )}
                    <div>
                      <span className="text-gray-500">{t("orders.deliveryLabel")}</span>{" "}
                      <span className="font-medium text-gray-900">
                        {selected.deliveryDate ?? "-"}{" "}
                        <span className="text-gray-500">
                          {getDeliveryTimeLabel(selected.deliveryTime)}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Order Items */}
              <div>
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  {t("orders.itemsSection")}
                </h3>
                <div className="divide-y divide-gray-100 rounded-lg border border-gray-200">
                  {selected.items.map((item) => (
                    <div key={item.id} className="flex items-start gap-4 p-4">
                      <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded border border-gray-100 bg-gray-50">
                        {item.imageUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={item.imageUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] text-gray-400">
                            IMG
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-medium text-gray-900">
                            {item.productName}
                          </span>
                          {item.type === "product" ? (
                            <>
                              {item.brand && (
                                <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
                                  {item.brand}
                                </span>
                              )}
                              {item.condition && (
                                <span className="rounded bg-orange-50 px-1.5 py-0.5 text-[10px] font-medium text-orange-700">
                                  {CONDITION_LABELS[item.condition] ?? item.condition}
                                </span>
                              )}
                              {item.variantName && (
                                <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600">
                                  {item.variantName}
                                </span>
                              )}
                            </>
                          ) : (
                            <>
                              {item.provider && (
                                <span className="rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-medium text-purple-700">
                                  {item.provider}
                                </span>
                              )}
                              {(item.dataCapacity || item.group) && (
                                <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
                                  {item.dataCapacity || item.group}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                        {item.type === "product" ? (
                          <div className="mt-1 space-y-0.5 text-xs text-gray-500">
                            {item.condition && (
                              <div>
                                <span className="font-medium text-gray-600">{t("orders.conditionLabel")}</span>{" "}
                                {CONDITION_LABELS[item.condition] ?? item.condition}
                              </div>
                            )}
                            {item.variantName && (
                              <div>
                                <span className="font-medium text-gray-600">{t("orders.variantLabel")}</span>{" "}
                                {item.variantName}
                              </div>
                            )}
                            {item.originalPrice != null && (
                              <div>
                                <span className="font-medium text-gray-600">{t("orders.originalPriceLabel")}</span>{" "}
                                <span className={item.originalPrice > item.unitPrice ? "line-through text-gray-400" : ""}>
                                  {formatPrice(item.originalPrice)}
                                </span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="mt-1 space-y-0.5 text-xs text-gray-500">
                            <div className="flex flex-wrap gap-4">
                              {(item.dataCapacity || item.group) && (
                                <span>
                                  <span className="font-medium text-gray-600">Data Capacity:</span>{" "}
                                  {item.dataCapacity || item.group}
                                </span>
                              )}
                              {item.group && (
                                <span>
                                  <span className="font-medium text-gray-600">Group:</span>{" "}
                                  {item.group}
                                </span>
                              )}
                              {item.validityDays != null && (
                                <span>
                                  <span className="font-medium text-gray-600">Validity:</span>{" "}
                                  {item.validityDays} days
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-4">
                              {item.monthlyRate != null && (
                                <span>
                                  <span className="font-medium text-gray-600">Monthly:</span>{" "}
                                  {formatPrice(item.monthlyRate)}
                                </span>
                              )}
                              {item.nextBillingDate && (
                                <span>
                                  <span className="font-medium text-gray-600">Next bill:</span>{" "}
                                  {item.nextBillingDate}
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="flex-shrink-0 text-right text-sm">
                        <div className="text-gray-500">
                          {formatPrice(item.unitPrice)} × {item.quantity}
                        </div>
                        <div className="font-semibold text-gray-900">
                          {formatPrice(item.unitPrice * item.quantity)}
                        </div>
                      </div>
                    </div>
                  ))}
                  <div className="flex items-center justify-between bg-gray-50 px-4 py-3">
                    <span className="text-sm font-semibold text-gray-900">{t("orders.total")}</span>
                    <span className="text-lg font-bold text-indigo-700">
                      {formatPrice(selected.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  {t("orders.adminNotes")}
                </h3>
                <textarea
                  rows={3}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  placeholder={t("orders.notesPlaceholder")}
                />
                <button
                  type="button"
                  onClick={saveNotes}
                  disabled={saving || notesDraft === (selected.notes ?? "")}
                  className="mt-2 rounded-md bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 disabled:opacity-40"
                >
                  {t("orders.saveNotes")}
                </button>
              </div>

              {/* Status Actions */}
              <div className="flex items-center gap-2 border-t border-gray-200 pt-4">
                <span className="text-sm text-gray-500">{t("orders.changeStatus")}</span>
                {["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"].map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={saving || selected.status === s}
                    onClick={() => {
                      updateStatus(selected, s);
                      setSelected({ ...selected, status: s });
                    }}
                    className={`rounded border px-3 py-1 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
                      STATUS_STYLES[s] ?? ""
                    } hover:opacity-80`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
