"use client";

import { useState, useEffect, useCallback } from "react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import Image from "next/image";
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  MapPin,
  Loader2,
  CheckCircle2,
  Package,
  User,
  Truck,
} from "lucide-react";
import { useCartStore, getCartTotal, getCartItemCount, getCartLineKey } from "@/lib/cart-store";
import {
  getCartLabels,
  getPricingLabels,
  getAddressLookupLabels,
  DELIVERY_TIME_OPTIONS,
} from "@/lib/pricing-labels";
import AddressLookupModal from "@/components/AddressLookupModal";

const CONDITION_KEYS: Record<string, string> = {
  CU_DEP: "conditionCuDep",
  TRAY_XUOC: "conditionTrayXuoc",
  XUOC_CAN: "conditionXuocCan",
  DA_KICH_HOAT: "conditionDaKichHoat",
  DOI_BAO_HANH: "conditionDoiBaoHanh",
};

const formatPrice = (n: number) =>
  new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" }).format(n);

function getMinDeliveryDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split("T")[0];
}

export default function CartPage() {
  const locale = useLocale();
  const cl = getCartLabels(locale);
  const pl = getPricingLabels(locale);
  const al = getAddressLookupLabels(locale);
  const t = useTranslations("Products");

  const items = useCartStore((s) => s.items);
  const removeItem = useCartStore((s) => s.removeItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const clearCart = useCartStore((s) => s.clearCart);

  const total = getCartTotal(items);
  const count = getCartItemCount(items);

  const [form, setForm] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    postalCode: "",
    address1: "",
    deliveryDate: "",
    deliveryTime: "anytime",
    notes: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState<{
    orderNumber: string;
  } | null>(null);

  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);

  const [addressModalOpen, setAddressModalOpen] = useState(false);

  const handlePostalCodeChange = useCallback((value: string) => {
    const clean = value.replace(/[^0-9-]/g, "").replace(/-/g, "").slice(0, 7);
    setForm((prev) => ({ ...prev, postalCode: clean }));

    if (clean.length === 7) {
      setAddressModalOpen(true);
    }
  }, []);

  const handleAddressSelected = useCallback((address: string) => {
    setForm((prev) => ({ ...prev, address1: address }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.address1;
      delete next.postalCode;
      return next;
    });
  }, []);

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.customerName.trim()) errs.customerName = cl.required;
    if (!form.customerPhone.trim()) errs.customerPhone = cl.required;
    if (!form.customerEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customerEmail))
      errs.customerEmail = cl.required;
    if (!form.postalCode || form.postalCode.length !== 7) errs.postalCode = cl.required;
    if (!form.address1.trim()) errs.address1 = cl.required;
    if (!form.deliveryDate) errs.deliveryDate = cl.required;
    if (!form.deliveryTime) errs.deliveryTime = cl.required;
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || items.length === 0) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          locale,
          items: items.map((item) => ({
            productId: item.productId,
            productName: item.name,
            productSlug: item.slug,
            type: item.type,
            provider: item.provider,
            group: item.group,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            monthlyRate: item.monthlyRate,
            nextBillingDate: item.nextBillingDate,
            imageUrl: item.imageUrl,
            dataCapacity: item.dataCapacity,
            validityDays: item.validityDays,
            variantId: item.variantId,
            variantName: item.variantName,
            originalPrice: item.originalPrice,
            condition: item.condition,
            brand: item.brand,
          })),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setOrderResult({ orderNumber: data.orderNumber });
        clearCart();
      }
    } catch {
      // network error
    } finally {
      setSubmitting(false);
    }
  };

  if (!hydrated) {
    return (
      <section className="py-12 text-center text-sm text-gray-500">Loading...</section>
    );
  }

  // ── Success Screen ──
  if (orderResult) {
    return (
      <section className="mx-auto max-w-lg py-16 text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
          <CheckCircle2 className="h-10 w-10 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900">{cl.orderSuccess}</h1>
        <p className="mt-2 text-gray-600">{cl.orderSuccessDesc}</p>
        <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6">
          <p className="text-sm text-gray-500">{cl.orderNumber}</p>
          <p className="mt-1 text-2xl font-bold tracking-wide text-indigo-700">
            {orderResult.orderNumber}
          </p>
        </div>
        <Link
          href={`/${locale}/sim-the`}
          className="mt-8 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          {cl.continueShopping}
        </Link>
      </section>
    );
  }

  // ── Empty Cart ──
  if (items.length === 0) {
    return (
      <section className="py-16 text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gray-100">
          <ShoppingCart className="h-9 w-9 text-gray-400" />
        </div>
        <h1 className="text-xl font-semibold text-gray-900">{cl.emptyCart}</h1>
        <p className="mt-2 text-sm text-gray-500">{cl.emptyCartDesc}</p>
        <Link
          href={`/${locale}/sim-the`}
          className="mt-8 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          {cl.continueShopping}
        </Link>
      </section>
    );
  }

  // ── Cart + Checkout Form ──
  return (
    <section className="max-w-full space-y-6 overflow-hidden">
      <h1 className="text-2xl font-bold text-gray-900">{cl.shoppingCart}</h1>

      <form onSubmit={handleSubmit} className="grid min-w-0 gap-8 lg:grid-cols-5">
        {/* ── Left: Cart Items ── */}
        <div className="min-w-0 space-y-4 lg:col-span-3">
          {items.map((item) => (
            <div
              key={getCartLineKey(item)}
              className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
            >
              <div className="flex gap-3 p-3 sm:gap-4 sm:p-4">
                {/* Image */}
                <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border border-gray-100 bg-gray-50 sm:h-24 sm:w-24">
                  {item.imageUrl ? (
                    <Image src={item.imageUrl} alt={item.name} width={96} height={96} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-gray-400">
                      No img
                    </div>
                  )}
                </div>

                {/* Product Info */}
                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    {item.type === "product" ? (
                      <>
                        <div className="mb-1 flex flex-wrap gap-1">
                          {item.brand && (
                            <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
                              {item.brand}
                            </span>
                          )}
                          {item.condition && (
                            <span className="rounded bg-orange-50 px-1.5 py-0.5 text-[10px] font-medium text-orange-700">
                              {CONDITION_KEYS[item.condition]
                                ? t(CONDITION_KEYS[item.condition])
                                : item.condition}
                            </span>
                          )}
                          {item.variantName && (
                            <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600">
                              {item.variantName}
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-gray-900">
                          {item.name}
                        </p>
                        <dl className="mt-1.5 space-y-0.5 text-xs text-gray-500">
                          {item.condition && (
                            <div className="flex gap-1">
                              <dt className="font-medium text-gray-600">{cl.conditionLabel}:</dt>
                              <dd>
                                {CONDITION_KEYS[item.condition]
                                  ? t(CONDITION_KEYS[item.condition])
                                  : item.condition}
                              </dd>
                            </div>
                          )}
                          {item.variantName && (
                            <div className="flex gap-1">
                              <dt className="font-medium text-gray-600">{cl.variantLabel}:</dt>
                              <dd>{item.variantName}</dd>
                            </div>
                          )}
                          {item.originalPrice != null && (
                            <div className="flex gap-1">
                              <dt className="font-medium text-gray-600">{cl.originalPriceLabel}:</dt>
                              <dd className={item.originalPrice > item.unitPrice ? "line-through text-gray-400" : ""}>
                                {formatPrice(item.originalPrice)}
                              </dd>
                            </div>
                          )}
                        </dl>
                      </>
                    ) : (
                      <>
                        <div className="mb-1 flex flex-wrap gap-1">
                          <span className="rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-medium text-purple-700">
                            {item.provider}
                          </span>
                          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
                            {item.dataCapacity || item.group}
                          </span>
                          <span className="text-[10px] text-gray-400">{item.validityDays}d</span>
                        </div>
                        <Link
                          href={`/${locale}/sim-the/${item.slug}`}
                          className="text-sm font-semibold text-gray-900 hover:text-blue-600 transition-colors"
                        >
                          {item.name}
                        </Link>
                        <div className="mt-1.5 flex flex-wrap items-center gap-3">
                          {item.monthlyRate != null && (
                            <span className="flex items-center gap-1 text-xs text-indigo-600">
                              <Package className="h-3 w-3" />
                              {cl.monthlyRateLabel}: {formatPrice(item.monthlyRate)}
                            </span>
                          )}
                          {item.nextBillingDate && (
                            <span className="text-xs text-gray-500">
                              {cl.nextBillLabel}: {item.nextBillingDate}
                            </span>
                          )}
                        </div>
                      </>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    {/* Quantity */}
                    <div className="flex items-center rounded-lg border border-gray-200">
                      <button
                        type="button"
                        onClick={() => updateQuantity(getCartLineKey(item), item.quantity - 1)}
                        className="flex h-7 w-7 items-center justify-center text-gray-500 transition hover:bg-gray-50 sm:h-8 sm:w-8"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="flex h-7 w-8 items-center justify-center border-x border-gray-200 text-sm font-medium text-gray-900 sm:h-8 sm:w-9">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(getCartLineKey(item), item.quantity + 1)}
                        className="flex h-7 w-7 items-center justify-center text-gray-500 transition hover:bg-gray-50 sm:h-8 sm:w-8"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3">
                      <span className="text-sm font-bold text-gray-900 sm:text-base">
                        {formatPrice(item.unitPrice * item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(getCartLineKey(item))}
                        className="rounded-md p-1 text-gray-400 transition hover:bg-red-50 hover:text-red-500 sm:p-1.5"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ── Right: Order Form ── */}
        <div className="min-w-0 space-y-5 lg:col-span-2">
          {/* Customer Info */}
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center gap-2 border-b border-gray-100 bg-gray-50/50 px-5 py-3">
              <User className="h-4 w-4 text-gray-500" />
              <h3 className="text-sm font-semibold text-gray-800">{cl.customerInfo}</h3>
            </div>
            <div className="space-y-3 p-5">
              <FormField
                label={cl.customerName}
                required
                error={errors.customerName}
              >
                <input
                  type="text"
                  value={form.customerName}
                  onChange={(e) => setForm((p) => ({ ...p, customerName: e.target.value }))}
                  className={inputClass(errors.customerName)}
                />
              </FormField>

              <FormField
                label={cl.customerPhone}
                required
                error={errors.customerPhone}
              >
                <input
                  type="tel"
                  value={form.customerPhone}
                  onChange={(e) => setForm((p) => ({ ...p, customerPhone: e.target.value }))}
                  className={inputClass(errors.customerPhone)}
                />
              </FormField>

              <FormField
                label={cl.customerEmail}
                required
                error={errors.customerEmail}
              >
                <input
                  type="email"
                  value={form.customerEmail}
                  onChange={(e) => setForm((p) => ({ ...p, customerEmail: e.target.value }))}
                  className={inputClass(errors.customerEmail)}
                />
              </FormField>
            </div>
          </div>

          {/* Shipping Info */}
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center gap-2 border-b border-gray-100 bg-gray-50/50 px-5 py-3">
              <Truck className="h-4 w-4 text-gray-500" />
              <h3 className="text-sm font-semibold text-gray-800">{cl.shippingInfo}</h3>
            </div>
            <div className="space-y-3 p-5">
              {/* Postal Code */}
              <FormField
                label={cl.postalCode}
                required
                error={errors.postalCode}
              >
                <div className="flex min-w-0 gap-2">
                  <div className="relative min-w-0 flex-1">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={8}
                      placeholder="000-0000"
                      value={form.postalCode.length > 3 ? `${form.postalCode.slice(0, 3)}-${form.postalCode.slice(3)}` : form.postalCode}
                      onChange={(e) => handlePostalCodeChange(e.target.value)}
                      className={inputClass(errors.postalCode, "pl-9")}
                    />
                    <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  </div>
                  {form.postalCode.length === 7 && (
                    <button
                      type="button"
                      onClick={() => setAddressModalOpen(true)}
                      className="shrink-0 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-blue-700"
                    >
                      {al.searchAddress}
                    </button>
                  )}
                </div>
              </FormField>

              {/* Address 1 */}
              <FormField
                label={cl.address1}
                required
                error={errors.address1}
              >
                <textarea
                  rows={2}
                  value={form.address1}
                  onChange={(e) => setForm((p) => ({ ...p, address1: e.target.value }))}
                  className={inputClass(errors.address1) + " resize-none"}
                />
              </FormField>

              {/* Delivery Date */}
              <FormField
                label={cl.deliveryDate}
                required
                error={errors.deliveryDate}
              >
                <input
                  type="date"
                  min={getMinDeliveryDate()}
                  value={form.deliveryDate}
                  onChange={(e) => setForm((p) => ({ ...p, deliveryDate: e.target.value }))}
                  className={inputClass(errors.deliveryDate)}
                />
              </FormField>

              {/* Delivery Time */}
              <FormField
                label={cl.deliveryTime}
                required
                error={errors.deliveryTime}
              >
                <select
                  value={form.deliveryTime}
                  onChange={(e) => setForm((p) => ({ ...p, deliveryTime: e.target.value }))}
                  className={inputClass(errors.deliveryTime)}
                >
                  {DELIVERY_TIME_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </FormField>

              {/* Notes */}
              <FormField label={cl.notes}>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  className={inputClass()}
                />
              </FormField>
            </div>
          </div>

          {/* Order Summary */}
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center gap-2 border-b border-gray-100 bg-gray-50/50 px-5 py-3">
              <ShoppingCart className="h-4 w-4 text-gray-500" />
              <h3 className="text-sm font-semibold text-gray-800">{cl.orderSummary}</h3>
            </div>
            <div className="divide-y divide-gray-100 px-5">
              {items.map((item) => (
                <div key={getCartLineKey(item)} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{item.name}</p>
                    <p className="text-xs text-gray-500">
                      x{item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-gray-900">
                    {formatPrice(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t border-gray-200 bg-gradient-to-br from-indigo-50 via-white to-purple-50 px-5 py-4">
              <div className="flex items-center justify-between">
                <span className="text-base font-semibold text-gray-900">
                  {cl.total} ({count} {cl.items})
                </span>
                <span className="text-xl font-bold text-indigo-700">
                  {formatPrice(total)}
                </span>
              </div>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-3.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              cl.placeOrder
            )}
          </button>
        </div>
      </form>

      <AddressLookupModal
        isOpen={addressModalOpen}
        postalCode={form.postalCode}
        locale={locale}
        onClose={() => setAddressModalOpen(false)}
        onAddressSelected={handleAddressSelected}
      />
    </section>
  );
}

/* ── Helper Components ── */

function FormField({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center gap-1 text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500">*</span>}
      </span>
      {children}
      {error && (
        <p className="mt-1 text-xs text-red-500">{error}</p>
      )}
    </label>
  );
}

function inputClass(error?: string, extra?: string): string {
  return [
    "w-full min-w-0 rounded-lg border px-3 py-2.5 text-sm outline-none transition",
    error
      ? "border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-100"
      : "border-gray-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100",
    extra,
  ]
    .filter(Boolean)
    .join(" ");
}
