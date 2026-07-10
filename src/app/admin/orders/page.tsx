"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { DELIVERY_TIME_OPTIONS } from "@/lib/pricing-labels";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";
import Pagination from "@/components/admin/Pagination";

const PAGE_SIZE = 30;

const STATUSES = ["", "PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

// Pill: chữ màu đậm + nền tint (PENDING=warn, CONFIRMED=accent, SHIPPED=info, DELIVERED=ok, CANCELLED=danger)
const STATUS_STYLES: Record<string, string> = {
  PENDING: "text-warn bg-[#FFF6E8]",
  CONFIRMED: "text-accent bg-[#EFF6FF]",
  SHIPPED: "text-info bg-[#F1EFFE]",
  DELIVERED: "text-ok bg-[#EAFBF2]",
  CANCELLED: "text-danger bg-[#FDECEC]",
};

// Nút đổi trạng thái trong modal: chữ màu + viền tông nhạt tương ứng
const STATUS_BTN_STYLES: Record<string, string> = {
  PENDING: "text-warn border-[#FCE7B0]",
  CONFIRMED: "text-accent border-[#C9DDFB]",
  SHIPPED: "text-info border-[#DCD3FB]",
  DELIVERED: "text-ok border-[#BFE9D3]",
  CANCELLED: "text-danger border-[#FAD2CE]",
};

const STATUS_LABEL_KEYS: Record<string, string> = {
  PENDING: "orders.statusPending",
  CONFIRMED: "orders.statusConfirmed",
  SHIPPED: "orders.statusShipped",
  DELIVERED: "orders.statusDelivered",
  CANCELLED: "orders.statusCancelled",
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
    <section>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-.02em] text-ink">{t("orders.title")}</h1>
          <p className="mt-1.5 text-[13.5px] text-ink-3">
            {t("orders.subtitle")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {counts.PENDING > 0 && (
            <span className="rounded-badge bg-[#FFF6E8] px-3 py-1.5 font-mono text-[11px] font-semibold text-warn">
              {counts.PENDING} {t("orders.pending")}
            </span>
          )}
          {counts.CONFIRMED > 0 && (
            <span className="rounded-badge bg-[#EFF6FF] px-3 py-1.5 font-mono text-[11px] font-semibold text-accent">
              {counts.CONFIRMED} {t("orders.confirmed")}
            </span>
          )}
          {counts.SHIPPED > 0 && (
            <span className="rounded-badge bg-[#F1EFFE] px-3 py-1.5 font-mono text-[11px] font-semibold text-info">
              {counts.SHIPPED} {t("orders.shipped")}
            </span>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="mt-[22px] flex flex-wrap items-center gap-[11px]">
        <div className="flex overflow-hidden rounded-[11px] border border-[#E2E5EA] bg-white">
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => selectStatus(s)}
              className={`px-[15px] py-[9px] text-[12.5px] transition-colors ${
                filterStatus === s
                  ? "bg-accent font-semibold text-white"
                  : "font-medium text-ink-2 hover:bg-[#F7F8FA]"
              }`}
            >
              {s ? t(STATUS_LABEL_KEYS[s]) : t("common.all")}
            </button>
          ))}
        </div>
        <form onSubmit={handleSearch} className="relative w-full max-w-[260px]">
          <Search
            className="pointer-events-none absolute left-[13px] top-1/2 h-[15px] w-[15px] -translate-y-1/2 text-[#9AA3B2]"
            strokeWidth={2}
          />
          <input
            type="text"
            placeholder={t("orders.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-[42px] w-full rounded-[11px] border border-[#E2E5EA] bg-white pl-9 pr-3.5 text-[13.5px] focus:border-accent focus:outline-none"
          />
        </form>
      </div>

      {/* Table */}
      {loading ? (
        <p className="mt-5 text-[13px] text-ink-3">{t("common.loading")}</p>
      ) : orders.length === 0 ? (
        <div className="mt-5 rounded-[18px] border border-dashed border-[#E2E5EA] bg-white p-9 text-center text-[13px] text-ink-3">
          {t("orders.noOrders")}
        </div>
      ) : (
        <div className="mt-5 overflow-hidden rounded-[18px] border border-[#ECEEF2] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#ECEEF2] bg-[#FAFBFC]">
                  <th className="px-[18px] py-[13px] font-mono text-[10.5px] font-semibold uppercase tracking-[.05em] text-[#9AA3B2]">{t("orders.order")}</th>
                  <th className="px-[18px] py-[13px] font-mono text-[10.5px] font-semibold uppercase tracking-[.05em] text-[#9AA3B2]">{t("orders.customer")}</th>
                  <th className="px-[18px] py-[13px] font-mono text-[10.5px] font-semibold uppercase tracking-[.05em] text-[#9AA3B2]">{t("orders.items")}</th>
                  <th className="px-[18px] py-[13px] font-mono text-[10.5px] font-semibold uppercase tracking-[.05em] text-[#9AA3B2]">{t("orders.total")}</th>
                  <th className="px-[18px] py-[13px] font-mono text-[10.5px] font-semibold uppercase tracking-[.05em] text-[#9AA3B2]">{t("orders.delivery")}</th>
                  <th className="px-[18px] py-[13px] font-mono text-[10.5px] font-semibold uppercase tracking-[.05em] text-[#9AA3B2]">{t("common.status")}</th>
                  <th className="px-[18px] py-[13px] font-mono text-[10.5px] font-semibold uppercase tracking-[.05em] text-[#9AA3B2]">{t("orders.date")}</th>
                  <th className="px-[18px] py-[13px] text-right font-mono text-[10.5px] font-semibold uppercase tracking-[.05em] text-[#9AA3B2]">{t("common.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr
                    key={o.id}
                    role="button"
                    tabIndex={0}
                    className="cursor-pointer border-t border-[#F2F3F6] transition-colors hover:bg-[#FAFBFC]"
                    onClick={() => openDetail(o)}
                    onKeyDown={(e) => { if (e.key === "Enter") openDetail(o); }}
                  >
                    <td className="whitespace-nowrap px-[18px] py-[13px] font-mono text-xs font-semibold text-info">
                      {o.orderNumber}
                    </td>
                    <td className="px-[18px] py-[13px]">
                      <div className="text-[13.5px] font-semibold text-ink">{o.customerName}</div>
                      <div className="mt-0.5 text-[11.5px] text-[#9AA3B2]">{o.customerPhone}</div>
                    </td>
                    <td className="whitespace-nowrap px-[18px] py-[13px] text-[12.5px] text-ink-2">
                      {o.items.length} {t("orders.productsUnit")}
                      <span className="text-[#A6AEBB]"> · </span>
                      {o.items.reduce((s, i) => s + i.quantity, 0)} {t("orders.qtyUnit")}
                    </td>
                    <td className="whitespace-nowrap px-[18px] py-[13px] text-[13.5px] font-semibold text-ink">{formatPrice(o.totalAmount)}</td>
                    <td className="whitespace-nowrap px-[18px] py-[13px]">
                      <div className="text-[12.5px] text-[#3F4754]">{o.deliveryDate ?? "-"}</div>
                      <div className="mt-0.5 text-[11px] text-[#A6AEBB]">{getDeliveryTimeLabel(o.deliveryTime)}</div>
                    </td>
                    <td className="px-[18px] py-[13px]">
                      <span
                        className={`inline-block rounded-badge px-[9px] py-[3px] font-mono text-[10px] font-semibold ${
                          STATUS_STYLES[o.status] ?? "bg-[#F2F4F7] text-ink-2"
                        }`}
                      >
                        {o.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-[18px] py-[13px] text-[11.5px] text-ink-3">
                      {formatDate(o.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-[18px] py-[13px] text-right" onClick={(e) => e.stopPropagation()}>
                      {NEXT_STATUS[o.status] && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => updateStatus(o, NEXT_STATUS[o.status])}
                          className="rounded-[9px] bg-[#EFF6FF] px-[11px] py-1.5 text-[11.5px] font-semibold text-accent transition-colors hover:bg-[#E2EDFE] disabled:opacity-50"
                        >
                          → {NEXT_STATUS[o.status]}
                        </button>
                      )}
                      {o.status === "PENDING" && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => updateStatus(o, "CANCELLED")}
                          className="ml-1.5 rounded-[9px] border border-[#FADADA] px-[11px] py-[5px] text-[11.5px] font-semibold text-danger transition-colors hover:bg-[#FDECEC] disabled:opacity-50"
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
        </div>
      )}

      {!loading && orders.length > 0 && (
        <Pagination page={page} pageSize={PAGE_SIZE} total={total} onChange={setPage} />
      )}

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[rgba(14,17,22,.4)] px-5 py-14">
          <div
            className="w-full max-w-[660px] rounded-[20px] bg-white shadow-[0_30px_60px_-20px_rgba(0,0,0,.35)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-line-soft px-[26px] py-[22px]">
              <div>
                <h2 className="text-[17px] font-semibold text-ink">
                  {t("orders.orderDetail")} {selected.orderNumber}
                </h2>
                <p className="mt-1 text-xs text-[#9AA3B2]">{formatDate(selected.createdAt)}</p>
              </div>
              <div className="flex items-center gap-2.5">
                <span
                  className={`rounded-badge px-2.5 py-1 font-mono text-[10.5px] font-semibold ${
                    STATUS_STYLES[selected.status] ?? "bg-[#F2F4F7] text-ink-2"
                  }`}
                >
                  {selected.status}
                </span>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] text-[#8A93A3] transition-colors hover:bg-[#F2F4F7]"
                >
                  <X className="h-[17px] w-[17px]" strokeWidth={1.8} />
                </button>
              </div>
            </div>

            <div className="flex max-h-[64vh] flex-col gap-5 overflow-y-auto px-[26px] py-[22px]">
              {/* Customer & Shipping */}
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="rounded-[14px] border border-[#ECEEF2] p-4">
                  <div className="font-mono text-[10px] uppercase tracking-[.06em] text-[#9AA3B2]">
                    {t("orders.customerSection")}
                  </div>
                  <div className="mt-2.5 text-[13.5px] font-semibold text-ink">{selected.customerName}</div>
                  <a href={`tel:${selected.customerPhone}`} className="mt-[5px] block text-[12.5px] text-accent">
                    {selected.customerPhone}
                  </a>
                  <a href={`mailto:${selected.customerEmail}`} className="mt-0.5 block break-all text-[12.5px] text-accent">
                    {selected.customerEmail}
                  </a>
                  <span className="mt-2 inline-block rounded-[6px] bg-[#F2F4F7] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-2">
                    {selected.locale.toUpperCase()}
                  </span>
                </div>

                <div className="rounded-[14px] border border-[#ECEEF2] p-4">
                  <div className="font-mono text-[10px] uppercase tracking-[.06em] text-[#9AA3B2]">
                    {t("orders.shippingSection")}
                  </div>
                  <div className="mt-2.5 text-[13px] text-[#3F4754]">
                    <span className="font-mono">
                      〒{selected.postalCode.slice(0, 3)}-{selected.postalCode.slice(3)}
                    </span>{" "}
                    {selected.address1}
                  </div>
                  {selected.address2 && (
                    <div className="mt-0.5 text-[13px] text-[#3F4754]">{selected.address2}</div>
                  )}
                  <div className="mt-1.5 text-[12.5px] font-semibold text-ink">
                    {selected.deliveryDate ?? "-"}{" "}
                    <span className="font-normal text-[#8A93A3]">
                      {getDeliveryTimeLabel(selected.deliveryTime)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Order Items */}
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[.06em] text-[#9AA3B2]">
                  {t("orders.itemsSection")}
                </div>
                <div className="mt-2.5 overflow-hidden rounded-[14px] border border-[#ECEEF2]">
                  {selected.items.map((item) => (
                    <div key={item.id} className="flex items-start gap-[13px] border-b border-[#F2F3F6] px-4 py-[13px]">
                      <div className="h-11 w-11 flex-shrink-0 overflow-hidden rounded-[11px] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_7px,#F7F9FC_7px_14px)]">
                        {item.imageUrl && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={item.imageUrl} alt="" className="h-full w-full object-cover" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[13px] font-semibold text-ink">
                            {item.productName}
                          </span>
                          {item.type === "product" ? (
                            <>
                              {item.brand && (
                                <span className="rounded-[5px] bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-semibold text-accent">
                                  {item.brand}
                                </span>
                              )}
                              {item.condition && (
                                <span className="rounded-[5px] bg-[#FFF6E8] px-1.5 py-0.5 text-[10px] font-semibold text-warn">
                                  {CONDITION_LABELS[item.condition] ?? item.condition}
                                </span>
                              )}
                              {item.variantName && (
                                <span className="rounded-[5px] bg-[#F2F4F7] px-1.5 py-0.5 text-[10px] font-semibold text-ink-2">
                                  {item.variantName}
                                </span>
                              )}
                            </>
                          ) : (
                            <>
                              {item.provider && (
                                <span className="rounded-[5px] bg-[#F1EFFE] px-1.5 py-0.5 text-[10px] font-semibold text-info">
                                  {item.provider}
                                </span>
                              )}
                              {(item.dataCapacity || item.group) && (
                                <span className="rounded-[5px] bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-semibold text-accent">
                                  {item.dataCapacity || item.group}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                        {item.type === "product" ? (
                          <div className="mt-1 space-y-0.5 text-[11.5px] text-[#8A93A3]">
                            {item.condition && (
                              <div>
                                <span className="font-medium text-ink-2">{t("orders.conditionLabel")}</span>{" "}
                                {CONDITION_LABELS[item.condition] ?? item.condition}
                              </div>
                            )}
                            {item.variantName && (
                              <div>
                                <span className="font-medium text-ink-2">{t("orders.variantLabel")}</span>{" "}
                                {item.variantName}
                              </div>
                            )}
                            {item.originalPrice != null && (
                              <div>
                                <span className="font-medium text-ink-2">{t("orders.originalPriceLabel")}</span>{" "}
                                <span className={item.originalPrice > item.unitPrice ? "text-[#A6AEBB] line-through" : ""}>
                                  {formatPrice(item.originalPrice)}
                                </span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="mt-1 space-y-0.5 text-[11.5px] text-[#8A93A3]">
                            <div className="flex flex-wrap gap-x-4 gap-y-0.5">
                              {(item.dataCapacity || item.group) && (
                                <span>
                                  <span className="font-medium text-ink-2">Data Capacity:</span>{" "}
                                  {item.dataCapacity || item.group}
                                </span>
                              )}
                              {item.group && (
                                <span>
                                  <span className="font-medium text-ink-2">Group:</span>{" "}
                                  {item.group}
                                </span>
                              )}
                              {item.validityDays != null && (
                                <span>
                                  <span className="font-medium text-ink-2">Validity:</span>{" "}
                                  {item.validityDays} days
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-x-4 gap-y-0.5">
                              {item.monthlyRate != null && (
                                <span>
                                  <span className="font-medium text-ink-2">Monthly:</span>{" "}
                                  {formatPrice(item.monthlyRate)}
                                </span>
                              )}
                              {item.nextBillingDate && (
                                <span>
                                  <span className="font-medium text-ink-2">Next bill:</span>{" "}
                                  {item.nextBillingDate}
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="flex-shrink-0 whitespace-nowrap text-right">
                        <div className="text-[12.5px] text-ink-2">
                          {formatPrice(item.unitPrice)} × {item.quantity}
                        </div>
                        <div className="mt-0.5 text-[13px] font-semibold text-ink">
                          {formatPrice(item.unitPrice * item.quantity)}
                        </div>
                      </div>
                    </div>
                  ))}
                  <div className="flex items-center justify-between bg-[#FAFBFC] px-4 py-[13px]">
                    <span className="text-[13px] font-semibold text-ink">{t("orders.grandTotal")}</span>
                    <span className="text-base font-bold text-accent">
                      {formatPrice(selected.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[.06em] text-[#9AA3B2]">
                  {t("orders.adminNotes")}
                </div>
                <textarea
                  rows={2}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  className="mt-2.5 w-full resize-y rounded-[11px] border border-[#E2E5EA] px-3.5 py-2.5 text-[13px] focus:border-accent focus:outline-none"
                  placeholder={t("orders.notesPlaceholder")}
                />
                <button
                  type="button"
                  onClick={saveNotes}
                  disabled={saving || notesDraft === (selected.notes ?? "")}
                  className="mt-2 rounded-[9px] bg-[#EFF6FF] px-[15px] py-2 text-[12.5px] font-semibold text-accent transition-colors hover:bg-[#E2EDFE] disabled:opacity-40"
                >
                  {t("orders.saveNotes")}
                </button>
              </div>

              {/* Status Actions */}
              <div className="flex flex-wrap items-center gap-2 border-t border-line-soft pt-4">
                <span className="mr-0.5 text-[12.5px] text-[#8A93A3]">{t("orders.changeStatus")}</span>
                {["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"].map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={saving || selected.status === s}
                    onClick={() => {
                      updateStatus(selected, s);
                      setSelected({ ...selected, status: s });
                    }}
                    className={`rounded-[9px] border bg-white px-[11px] py-1.5 font-mono text-[10.5px] font-semibold transition-colors hover:bg-[#FAFBFC] disabled:cursor-not-allowed disabled:opacity-40 ${
                      STATUS_BTN_STYLES[s] ?? "border-[#E2E5EA] text-ink-2"
                    }`}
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
