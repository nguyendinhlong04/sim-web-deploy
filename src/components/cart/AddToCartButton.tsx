"use client";

import { useState } from "react";
import { ShoppingCart, Check } from "lucide-react";
import { useCartStore, type CartItem } from "@/lib/cart-store";
import { getCartLabels } from "@/lib/pricing-labels";
import { useLocale } from "next-intl";
import { useCartDrawer } from "./CartProvider";

type AddToCartButtonProps = {
  product: Omit<CartItem, "quantity">;
  variant?: "full" | "icon";
};

export default function AddToCartButton({ product, variant = "full" }: AddToCartButtonProps) {
  const locale = useLocale();
  const cl = getCartLabels(locale);
  const addItem = useCartStore((s) => s.addItem);
  const { setOpen } = useCartDrawer();
  const [added, setAdded] = useState(false);

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addItem(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
    if (variant === "full") {
      setOpen(true);
    }
  };

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={handleAdd}
        className={`flex h-8 w-8 items-center justify-center rounded-full shadow-md transition-all duration-200 ${
          added
            ? "bg-green-500 text-white scale-110"
            : "bg-white text-gray-700 hover:bg-blue-600 hover:text-white hover:scale-110"
        }`}
        aria-label={cl.addToCart}
      >
        {added ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-3.5 w-3.5" />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleAdd}
      className={`flex w-full items-center justify-center gap-2 rounded-xl py-4 text-lg font-bold transition-all duration-200 ${
        added
          ? "bg-green-500 text-white shadow-lg shadow-green-200"
          : "bg-red-600 text-white shadow-lg shadow-red-200 hover:bg-red-700 hover:shadow-xl hover:shadow-red-300"
      }`}
    >
      {added ? (
        <>
          <Check className="h-5 w-5" />
          {cl.addedToCart}
        </>
      ) : (
        <>
          <ShoppingCart className="h-5 w-5" />
          {cl.buyNow}
        </>
      )}
    </button>
  );
}
