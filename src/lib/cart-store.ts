"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  imageUrl: string;
  quantity: number;
  unitPrice: number;
  /** "sim" for SIM products, "product" for general catalog products */
  type?: "sim" | "product";
  // SIM-specific fields
  provider?: string;
  group?: string;
  dataCapacity?: string;
  validityDays?: number;
  monthlyRate?: number | null;
  nextBillingDate?: string | null;
  // General product fields
  variantId?: string;
  variantName?: string;
  originalPrice?: number;
  condition?: string;
  brand?: string;
};

type CartState = {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">) => void;
  removeItem: (lineKey: string) => void;
  updateQuantity: (lineKey: string, quantity: number) => void;
  clearCart: () => void;
};

/**
 * Stable identity for a cart line. Two items with the same productId but
 * different variantId (e.g. different colors, or different SIM outright plans)
 * are distinct lines and must be addressable independently.
 */
export function getCartLineKey(item: {
  productId: string;
  variantId?: string;
}): string {
  return item.variantId ? `${item.productId}__${item.variantId}` : item.productId;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],

      addItem: (item) =>
        set((state) => {
          const key = getCartLineKey(item);
          const existing = state.items.find((i) => getCartLineKey(i) === key);
          if (existing) {
            return {
              items: state.items.map((i) =>
                getCartLineKey(i) === key ? { ...i, quantity: i.quantity + 1 } : i,
              ),
            };
          }
          return { items: [...state.items, { ...item, quantity: 1 }] };
        }),

      removeItem: (lineKey) =>
        set((state) => ({
          items: state.items.filter((i) => getCartLineKey(i) !== lineKey),
        })),

      updateQuantity: (lineKey, quantity) =>
        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter((i) => getCartLineKey(i) !== lineKey)
              : state.items.map((i) =>
                  getCartLineKey(i) === lineKey ? { ...i, quantity } : i,
                ),
        })),

      clearCart: () => set({ items: [] }),
    }),
    { name: "sim-cart" },
  ),
);

export function getCartTotal(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
}

export function getCartItemCount(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.quantity, 0);
}
