"use client";

import { useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import Image from "next/image";
import { ShoppingCart, X, Plus, Minus, Trash2, ArrowRight, Lock, Smartphone } from "lucide-react";
import { useCartStore, getCartTotal, getCartItemCount, getCartLineKey } from "@/lib/cart-store";
import { getCartLabels, getPricingLabels } from "@/lib/pricing-labels";
import { useCartDrawer } from "./CartProvider";

const CONDITION_KEYS: Record<string, string> = {
  CU_DEP: "conditionCuDep",
  TRAY_XUOC: "conditionTrayXuoc",
  XUOC_CAN: "conditionXuocCan",
  DA_KICH_HOAT: "conditionDaKichHoat",
  DOI_BAO_HANH: "conditionDoiBaoHanh",
};

/** Cart icon button for the header */
export function CartIconButton() {
  const items = useCartStore((s) => s.items);
  const { setOpen } = useCartDrawer();
  const count = getCartItemCount(items);
  const locale = useLocale();
  const cl = getCartLabels(locale);

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="relative rounded-[10px] p-2 text-ink transition hover:bg-[#F4F6F9]"
      aria-label={cl.shoppingCart}
    >
      <span className="relative block">
        <ShoppingCart className="h-[21px] w-[21px]" strokeWidth={1.6} />
        {count > 0 && (
          <span className="absolute -right-[7px] -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 font-mono text-[9.5px] font-semibold text-white">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </span>
    </button>
  );
}

const formatPrice = (n: number) =>
  new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" }).format(n);

const formatProductPrice = (n: number) =>
  new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" }).format(n);

/** Full-screen cart drawer overlay */
export default function CartDrawer() {
  const locale = useLocale();
  const cl = getCartLabels(locale);
  const pl = getPricingLabels(locale);
  const t = useTranslations("Products");
  const tc = useTranslations("Cart");
  const items = useCartStore((s) => s.items);
  const removeItem = useCartStore((s) => s.removeItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const { open, setOpen } = useCartDrawer();
  const count = getCartItemCount(items);
  const total = getCartTotal(items);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, setOpen]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100]">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/30 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      />

      {/* Drawer Panel */}
      <div
        className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-pop"
        style={{ animation: "slideInRight 0.3s ease-out" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line-soft px-5 py-4">
          <h2 className="text-[17px] font-semibold tracking-[-.01em] text-ink">
            {cl.shoppingCart}
            {count > 0 && (
              <span className="ml-2 font-mono text-xs font-normal text-ink-3">
                ({count} {cl.items})
              </span>
            )}
          </h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-[10px] p-1.5 text-ink-3 transition hover:bg-[#F4F6F9] hover:text-ink"
          >
            <X className="h-5 w-5" strokeWidth={1.6} />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#F1F4F8]">
                <ShoppingCart className="h-7 w-7 text-[#A6AEBB]" strokeWidth={1.6} />
              </div>
              <p className="text-base font-semibold text-ink">{cl.emptyCart}</p>
              <p className="mt-1 text-sm text-ink-3">{cl.emptyCartDesc}</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="mt-6 rounded-[12px] bg-accent px-[22px] py-3 text-sm font-semibold text-white transition hover:bg-accent-dark"
              >
                {cl.continueShopping}
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#F4F5F8] px-5">
              {items.map((item) => {
                const conditionText = item.condition
                  ? CONDITION_KEYS[item.condition]
                    ? t(CONDITION_KEYS[item.condition])
                    : item.condition
                  : null;
                const metaLine =
                  item.type === "product"
                    ? [item.brand, conditionText, item.variantName].filter(Boolean).join(" · ")
                    : [item.provider, item.dataCapacity || item.group].filter(Boolean).join(" · ");

                return (
                  <li key={getCartLineKey(item)} className="flex gap-3.5 py-4">
                    {/* Thumbnail */}
                    <div className="flex h-[72px] w-[72px] flex-shrink-0 items-center justify-center overflow-hidden rounded-[13px] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_9px,#F7F9FC_9px_18px)]">
                      {item.imageUrl ? (
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          width={72}
                          height={72}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Smartphone className="h-7 w-7 text-[#C2CAD6]" strokeWidth={1.3} />
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <p className="text-sm font-semibold leading-snug text-ink">{item.name}</p>
                        {metaLine && (
                          <p className="mt-1 text-[12.5px] text-ink-3">{metaLine}</p>
                        )}
                        {item.monthlyRate != null && (
                          <p className="mt-0.5 text-xs text-accent">
                            {pl.monthlyShort} {formatPrice(item.monthlyRate)}
                          </p>
                        )}
                        {item.nextBillingDate && (
                          <p className="text-xs text-ink-3">
                            {pl.nextBillShort} {item.nextBillingDate}
                          </p>
                        )}
                        {item.type === "product" &&
                          item.originalPrice &&
                          item.originalPrice > item.unitPrice && (
                            <p className="mt-0.5 text-xs text-[#A6AEBB] line-through">
                              {formatProductPrice(item.originalPrice)}
                            </p>
                          )}
                      </div>

                      <div className="mt-2.5 flex items-center justify-between">
                        {/* Quantity Controls */}
                        <div className="inline-flex items-center overflow-hidden rounded-[10px] border border-line">
                          <button
                            type="button"
                            onClick={() => updateQuantity(getCartLineKey(item), item.quantity - 1)}
                            className="flex h-7 w-7 items-center justify-center text-ink-2 transition hover:bg-[#F7F8FA]"
                          >
                            <Minus className="h-3.5 w-3.5" strokeWidth={1.6} />
                          </button>
                          <span className="w-7 text-center text-[13px] font-semibold text-ink">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(getCartLineKey(item), item.quantity + 1)}
                            className="flex h-7 w-7 items-center justify-center text-ink-2 transition hover:bg-[#F7F8FA]"
                          >
                            <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
                          </button>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <span className="text-sm font-semibold tracking-[-.02em] text-ink">
                            {item.type === "product"
                              ? formatProductPrice(item.unitPrice * item.quantity)
                              : formatPrice(item.unitPrice * item.quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeItem(getCartLineKey(item))}
                            className="rounded-md p-1 text-[#A6AEBB] transition-colors hover:text-ink"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.7} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="space-y-3 border-t border-line-soft px-5 py-4">
            <div className="flex items-baseline justify-between">
              <span className="text-[15px] font-semibold text-ink">{cl.total}</span>
              <span className="text-[22px] font-semibold tracking-[-.025em] text-ink">
                {formatPrice(total)}
              </span>
            </div>
            <Link
              href={`/${locale}/gio-hang`}
              onClick={() => setOpen(false)}
              className="flex w-full items-center justify-center gap-2 rounded-[14px] bg-accent py-3.5 text-[15px] font-semibold text-white transition hover:bg-accent-dark"
            >
              {cl.checkout}
              <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
            </Link>
            <div className="flex items-center justify-center gap-[7px] font-mono text-[11px] text-ink-3">
              <Lock className="h-3.5 w-3.5" strokeWidth={1.7} />
              {tc("secureCheckout")}
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes slideInRight {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
      `}</style>
    </div>
  );
}
