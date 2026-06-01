"use client";

import { useEffect } from "react";
import { useLocale } from "next-intl";
import Link from "next/link";
import Image from "next/image";
import { ShoppingCart, X, Plus, Minus, Trash2 } from "lucide-react";
import { useCartStore, getCartTotal, getCartItemCount, getCartLineKey } from "@/lib/cart-store";
import { getCartLabels, getPricingLabels } from "@/lib/pricing-labels";
import { useCartDrawer } from "./CartProvider";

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
      className="relative rounded-lg p-2 text-gray-600 transition hover:bg-gray-100"
      aria-label={cl.shoppingCart}
    >
      <ShoppingCart className="h-5 w-5" />
      {count > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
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
        className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
        style={{ animation: "slideInRight 0.3s ease-out" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 className="text-lg font-semibold text-gray-900">
            {cl.shoppingCart}
            {count > 0 && (
              <span className="ml-2 text-sm font-normal text-gray-500">
                ({count} {cl.items})
              </span>
            )}
          </h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
                <ShoppingCart className="h-7 w-7 text-gray-400" />
              </div>
              <p className="text-base font-medium text-gray-900">{cl.emptyCart}</p>
              <p className="mt-1 text-sm text-gray-500">{cl.emptyCartDesc}</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="mt-6 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
              >
                {cl.continueShopping}
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100 px-5">
              {items.map((item) => (
                <li key={getCartLineKey(item)} className="flex gap-3 py-4">
                  {/* Thumbnail */}
                  <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
                    {item.imageUrl ? (
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        width={80}
                        height={80}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-gray-400">
                        No img
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="mb-1 flex flex-wrap gap-1">
                        {item.type === "product" ? (
                          <>
                            {item.brand && (
                              <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
                                {item.brand}
                              </span>
                            )}
                            {item.condition && (
                              <span className="rounded bg-orange-50 px-1.5 py-0.5 text-[10px] font-medium text-orange-700">
                                {item.condition}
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
                            <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
                              {item.dataCapacity || item.group}
                            </span>
                          </>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-gray-900 leading-snug">
                        {item.name}
                      </p>
                      {item.monthlyRate != null && (
                        <p className="mt-0.5 text-xs text-indigo-600">
                          {pl.monthlyShort} {formatPrice(item.monthlyRate)}
                        </p>
                      )}
                      {item.nextBillingDate && (
                        <p className="text-xs text-gray-500">
                          {pl.nextBillShort} {item.nextBillingDate}
                        </p>
                      )}
                      {item.type === "product" && item.originalPrice && item.originalPrice > item.unitPrice && (
                        <p className="mt-0.5 text-xs text-gray-400 line-through">
                          {formatProductPrice(item.originalPrice)}
                        </p>
                      )}
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      {/* Quantity Controls */}
                      <div className="flex items-center rounded-lg border border-gray-200">
                        <button
                          type="button"
                          onClick={() => updateQuantity(getCartLineKey(item), item.quantity - 1)}
                          className="flex h-8 w-8 items-center justify-center text-gray-500 transition hover:bg-gray-50"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="flex h-8 w-8 items-center justify-center text-sm font-medium text-gray-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(getCartLineKey(item), item.quantity + 1)}
                          className="flex h-8 w-8 items-center justify-center text-gray-500 transition hover:bg-gray-50"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-gray-900">
                          {item.type === "product"
                            ? formatProductPrice(item.unitPrice * item.quantity)
                            : formatPrice(item.unitPrice * item.quantity)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeItem(getCartLineKey(item))}
                          className="rounded-md p-1 text-gray-400 transition hover:bg-red-50 hover:text-red-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-gray-200 px-5 py-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-base font-semibold text-gray-900">{cl.total}</span>
              <span className="text-xl font-bold text-indigo-700">{formatPrice(total)}</span>
            </div>
            <Link
              href={`/${locale}/gio-hang`}
              onClick={() => setOpen(false)}
              className="flex w-full items-center justify-center rounded-lg bg-blue-600 py-3 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              {cl.checkout}
            </Link>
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
