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
  ArrowLeft,
  ArrowRight,
  Lock,
  Smartphone,
} from "lucide-react";
import { useCartStore, getCartTotal, getCartItemCount, getCartLineKey } from "@/lib/cart-store";
import {
  getCartLabels,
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
  const al = getAddressLookupLabels(locale);
  const t = useTranslations("Products");
  const tNav = useTranslations("Nav");
  const tc = useTranslations("Cart");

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

  // Promo code UI — no promo engine exists yet: the discount row renders once a discount is applied.
  const [promoCode, setPromoCode] = useState("");
  const [promoError, setPromoError] = useState(false);
  const discount = 0;
  const handleApplyPromo = () => setPromoError(promoCode.trim().length > 0);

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
      <section className="py-12 text-center font-mono text-[13px] text-ink-3">Loading...</section>
    );
  }

  // ── Success Screen ──
  if (orderResult) {
    return (
      <section className="mx-auto max-w-lg py-16 text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-ok/10">
          <CheckCircle2 className="h-10 w-10 text-ok" strokeWidth={1.6} />
        </div>
        <h1 className="text-2xl font-semibold tracking-[-.02em] text-ink">{cl.orderSuccess}</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{cl.orderSuccessDesc}</p>
        <div className="mt-6 rounded-card border border-[#ECEEF2] bg-white p-6">
          <p className="font-mono text-[10.5px] uppercase tracking-[.08em] text-ink-3">{cl.orderNumber}</p>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-wide text-accent">
            {orderResult.orderNumber}
          </p>
        </div>
        <Link
          href={`/${locale}/sim-the`}
          className="mt-8 inline-flex items-center gap-2 rounded-[12px] bg-accent px-[22px] py-3 text-sm font-semibold text-white transition hover:bg-accent-dark"
        >
          {cl.continueShopping}
        </Link>
      </section>
    );
  }

  // ── Empty Cart ──
  if (items.length === 0) {
    return (
      <section className="min-w-0">
        <nav className="flex items-center gap-2 font-mono text-[11.5px] text-[#A6AEBB]">
          <Link href={`/${locale}`} className="transition-colors hover:text-ink-2">
            {tNav("home")}
          </Link>
          <span>/</span>
          <span className="text-ink-2">{cl.shoppingCart}</span>
        </nav>
        <h1 className="mt-5 text-[30px] font-semibold leading-tight tracking-[-.03em] text-ink sm:text-[36px]">
          {cl.shoppingCart}
        </h1>
        <p className="mt-2 font-mono text-[13px] text-ink-3">0 {cl.items}</p>

        <div className="mt-8 rounded-card border border-[#ECEEF2] bg-white px-6 py-16 text-center">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#F1F4F8]">
            <ShoppingCart className="h-9 w-9 text-[#A6AEBB]" strokeWidth={1.6} />
          </div>
          <h2 className="text-lg font-semibold text-ink">{cl.emptyCart}</h2>
          <p className="mt-1.5 text-sm text-ink-3">{cl.emptyCartDesc}</p>
          <Link
            href={`/${locale}/sim-the`}
            className="mt-7 inline-flex items-center gap-2 rounded-[12px] bg-accent px-[22px] py-3 text-sm font-semibold text-white transition hover:bg-accent-dark"
          >
            {cl.continueShopping}
          </Link>
        </div>
      </section>
    );
  }

  // ── Cart + Checkout Form ──
  return (
    <section className="min-w-0">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 font-mono text-[11.5px] text-[#A6AEBB]">
        <Link href={`/${locale}`} className="transition-colors hover:text-ink-2">
          {tNav("home")}
        </Link>
        <span>/</span>
        <span className="text-ink-2">{cl.shoppingCart}</span>
      </nav>
      <h1 className="mt-5 text-[30px] font-semibold leading-tight tracking-[-.03em] text-ink sm:text-[36px]">
        {cl.shoppingCart}
      </h1>
      <p className="mt-2 font-mono text-[13px] text-ink-3">
        {count} {cl.items}
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-8 grid min-w-0 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10"
      >
        {/* ── Left: Cart Items + Form ── */}
        <div className="min-w-0 space-y-5">
          {/* Items card */}
          <div className="overflow-hidden rounded-card border border-[#ECEEF2] bg-white">
            {items.map((item) => {
              const conditionText = item.condition
                ? CONDITION_KEYS[item.condition]
                  ? t(CONDITION_KEYS[item.condition])
                  : item.condition
                : null;
              const metaLine =
                item.type === "product"
                  ? [item.brand, conditionText, item.variantName].filter(Boolean).join(" · ")
                  : [
                      item.provider,
                      item.dataCapacity || item.group,
                      item.validityDays ? `${item.validityDays}d` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ");

              return (
                <div
                  key={getCartLineKey(item)}
                  className="flex items-start gap-4 border-b border-[#F4F5F8] p-4 sm:items-center sm:gap-[18px] sm:p-[22px]"
                >
                  {/* Thumbnail */}
                  <div className="flex h-[72px] w-[72px] flex-shrink-0 items-center justify-center overflow-hidden rounded-[13px] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_9px,#F7F9FC_9px_18px)] sm:h-[88px] sm:w-[88px] sm:rounded-[15px]">
                    {item.imageUrl ? (
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        width={88}
                        height={88}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Smartphone className="h-8 w-8 text-[#C2CAD6]" strokeWidth={1.3} />
                    )}
                  </div>

                  {/* Info */}
                  <div className="min-w-0 flex-1">
                    {item.type === "product" ? (
                      <h3 className="text-[15px] font-semibold leading-[1.3] text-ink sm:text-base">
                        {item.name}
                      </h3>
                    ) : (
                      <h3 className="text-[15px] font-semibold leading-[1.3] sm:text-base">
                        <Link
                          href={`/${locale}/sim-the/${item.slug}`}
                          className="text-ink transition-colors hover:text-accent"
                        >
                          {item.name}
                        </Link>
                      </h3>
                    )}
                    {metaLine && <p className="mt-[5px] text-[13px] text-ink-3">{metaLine}</p>}
                    {item.type !== "product" && item.monthlyRate != null && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-accent">
                        <Package className="h-3 w-3" strokeWidth={1.6} />
                        {cl.monthlyRateLabel}: {formatPrice(item.monthlyRate)}
                      </p>
                    )}
                    {item.type !== "product" && item.nextBillingDate && (
                      <p className="mt-0.5 text-xs text-ink-3">
                        {cl.nextBillLabel}: {item.nextBillingDate}
                      </p>
                    )}

                    {/* Quantity stepper */}
                    <div className="mt-3 inline-flex items-center overflow-hidden rounded-[10px] border border-line">
                      <button
                        type="button"
                        onClick={() => updateQuantity(getCartLineKey(item), item.quantity - 1)}
                        className="flex h-8 w-8 items-center justify-center text-ink-2 transition hover:bg-[#F7F8FA]"
                      >
                        <Minus className="h-[15px] w-[15px]" strokeWidth={1.6} />
                      </button>
                      <span className="w-8 text-center text-sm font-semibold text-ink">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(getCartLineKey(item), item.quantity + 1)}
                        className="flex h-8 w-8 items-center justify-center text-ink-2 transition hover:bg-[#F7F8FA]"
                      >
                        <Plus className="h-[15px] w-[15px]" strokeWidth={1.6} />
                      </button>
                    </div>
                  </div>

                  {/* Price + Remove */}
                  <div className="flex shrink-0 flex-col items-end gap-2.5 text-right">
                    {item.type === "product" &&
                      item.originalPrice != null &&
                      item.originalPrice > item.unitPrice && (
                        <span className="text-xs text-[#A6AEBB] line-through">
                          {formatPrice(item.originalPrice)}
                        </span>
                      )}
                    <span className="text-[15px] font-semibold tracking-[-.02em] text-ink sm:text-[17px]">
                      {formatPrice(item.unitPrice * item.quantity)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(getCartLineKey(item))}
                      className="inline-flex items-center gap-[5px] text-[12.5px] text-[#A6AEBB] transition-colors hover:text-ink"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.7} />
                      {cl.remove}
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Card footer */}
            <div className="px-4 py-[18px] sm:px-[22px]">
              <Link
                href={`/${locale}/sim-the`}
                className="inline-flex items-center gap-[7px] text-[13.5px] font-semibold text-accent transition-colors hover:text-accent-dark"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.8} />
                {cl.continueShopping}
              </Link>
            </div>
          </div>

          {/* Customer Info */}
          <div className="rounded-card border border-[#ECEEF2] bg-white">
            <div className="flex items-center gap-2 border-b border-[#F4F5F8] px-[22px] py-4">
              <User className="h-4 w-4 text-ink-3" strokeWidth={1.6} />
              <h2 className="text-[15px] font-semibold tracking-[-.01em] text-ink">
                {cl.customerInfo}
              </h2>
            </div>
            <div className="space-y-4 p-[22px]">
              <FormField label={cl.customerName} required error={errors.customerName}>
                <input
                  type="text"
                  value={form.customerName}
                  onChange={(e) => setForm((p) => ({ ...p, customerName: e.target.value }))}
                  className={inputClass(errors.customerName)}
                />
              </FormField>

              <FormField label={cl.customerPhone} required error={errors.customerPhone}>
                <input
                  type="tel"
                  value={form.customerPhone}
                  onChange={(e) => setForm((p) => ({ ...p, customerPhone: e.target.value }))}
                  className={inputClass(errors.customerPhone)}
                />
              </FormField>

              <FormField label={cl.customerEmail} required error={errors.customerEmail}>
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
          <div className="rounded-card border border-[#ECEEF2] bg-white">
            <div className="flex items-center gap-2 border-b border-[#F4F5F8] px-[22px] py-4">
              <Truck className="h-4 w-4 text-ink-3" strokeWidth={1.6} />
              <h2 className="text-[15px] font-semibold tracking-[-.01em] text-ink">
                {cl.shippingInfo}
              </h2>
            </div>
            <div className="space-y-4 p-[22px]">
              {/* Postal Code */}
              <FormField label={cl.postalCode} required error={errors.postalCode}>
                <div className="flex min-w-0 gap-2">
                  <div className="relative min-w-0 flex-1">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={8}
                      placeholder="000-0000"
                      value={
                        form.postalCode.length > 3
                          ? `${form.postalCode.slice(0, 3)}-${form.postalCode.slice(3)}`
                          : form.postalCode
                      }
                      onChange={(e) => handlePostalCodeChange(e.target.value)}
                      className={inputClass(errors.postalCode, "pl-9")}
                    />
                    <MapPin
                      className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A6AEBB]"
                      strokeWidth={1.6}
                    />
                  </div>
                  {form.postalCode.length === 7 && (
                    <button
                      type="button"
                      onClick={() => setAddressModalOpen(true)}
                      className="shrink-0 rounded-input bg-accent px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-accent-dark"
                    >
                      {al.searchAddress}
                    </button>
                  )}
                </div>
              </FormField>

              {/* Address 1 */}
              <FormField label={cl.address1} required error={errors.address1}>
                <textarea
                  rows={2}
                  value={form.address1}
                  onChange={(e) => setForm((p) => ({ ...p, address1: e.target.value }))}
                  className={inputClass(errors.address1) + " resize-none"}
                />
              </FormField>

              {/* Delivery Date */}
              <FormField label={cl.deliveryDate} required error={errors.deliveryDate}>
                <input
                  type="date"
                  min={getMinDeliveryDate()}
                  value={form.deliveryDate}
                  onChange={(e) => setForm((p) => ({ ...p, deliveryDate: e.target.value }))}
                  className={inputClass(errors.deliveryDate)}
                />
              </FormField>

              {/* Delivery Time */}
              <FormField label={cl.deliveryTime} required error={errors.deliveryTime}>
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
        </div>

        {/* ── Right: Order Summary ── */}
        <div className="min-w-0 lg:sticky lg:top-24">
          <div className="rounded-card border border-[#ECEEF2] bg-white p-5 sm:p-6">
            <h2 className="text-lg font-semibold tracking-[-.01em] text-ink">{cl.orderSummary}</h2>

            {/* Promo code */}
            <div className="mt-[18px] flex gap-[9px]">
              <input
                type="text"
                value={promoCode}
                onChange={(e) => {
                  setPromoCode(e.target.value);
                  setPromoError(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleApplyPromo();
                  }
                }}
                placeholder={tc("promoCode")}
                className="h-[46px] w-full min-w-0 flex-1 rounded-input border border-line bg-white px-3.5 text-[13.5px] text-ink outline-none transition placeholder:text-[#A6AEBB] focus:border-accent focus:ring-2 focus:ring-accent/10"
              />
              <button
                type="button"
                onClick={handleApplyPromo}
                className="shrink-0 rounded-input bg-accent/[.08] px-[18px] text-[13.5px] font-semibold text-accent transition hover:bg-accent/15"
              >
                {tc("apply")}
              </button>
            </div>
            {promoError && <p className="mt-2 text-xs text-danger">{tc("invalidPromo")}</p>}

            {/* Totals */}
            <div className="mt-5 flex flex-col gap-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink-2">{tc("subtotal")}</span>
                <span className="font-medium text-ink">{formatPrice(total)}</span>
              </div>
              {discount > 0 && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-ink-2">{tc("discount")}</span>
                  <span className="font-medium text-accent">−{formatPrice(discount)}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink-2">{tc("shipping")}</span>
                <span className="font-medium text-ink">{tc("free")}</span>
              </div>
            </div>

            <div className="mt-[18px] flex items-baseline justify-between border-t border-line-soft pt-[18px]">
              <span className="text-base font-semibold text-ink">{cl.total}</span>
              <span className="text-[26px] font-semibold tracking-[-.025em] text-ink">
                {formatPrice(total - discount)}
              </span>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={submitting}
              className="mt-[22px] flex w-full items-center justify-center gap-2 rounded-[14px] bg-accent px-4 py-4 text-[15.5px] font-semibold text-white transition hover:-translate-y-px hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  {cl.placeOrder}
                  <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
                </>
              )}
            </button>

            <div className="mt-4 flex items-center justify-center gap-[7px] font-mono text-[11px] text-ink-3">
              <Lock className="h-3.5 w-3.5" strokeWidth={1.7} />
              {tc("secureCheckout")}
            </div>
          </div>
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
      <span className="mb-1.5 flex items-center gap-1 text-[13px] font-medium text-ink-2">
        {label}
        {required && <span className="text-danger">*</span>}
      </span>
      {children}
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
    </label>
  );
}

function inputClass(error?: string, extra?: string): string {
  return [
    "w-full min-w-0 rounded-input border bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-[#A6AEBB]",
    error
      ? "border-danger/50 focus:border-danger focus:ring-2 focus:ring-danger/10"
      : "border-line focus:border-accent focus:ring-2 focus:ring-accent/10",
    extra,
  ]
    .filter(Boolean)
    .join(" ");
}
