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
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
};

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],

      addItem: (item) =>
        set((state) => {
          const key = item.variantId
            ? `${item.productId}__${item.variantId}`
            : item.productId;
          const existing = state.items.find((i) => {
            const iKey = i.variantId
              ? `${i.productId}__${i.variantId}`
              : i.productId;
            return iKey === key;
          });
          if (existing) {
            return {
              items: state.items.map((i) => {
                const iKey = i.variantId
                  ? `${i.productId}__${i.variantId}`
                  : i.productId;
                return iKey === key ? { ...i, quantity: i.quantity + 1 } : i;
              }),
            };
          }
          return { items: [...state.items, { ...item, quantity: 1 }] };
        }),

      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((i) => i.productId !== productId),
        })),

      updateQuantity: (productId, quantity) =>
        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter((i) => i.productId !== productId)
              : state.items.map((i) =>
                  i.productId === productId ? { ...i, quantity } : i,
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
