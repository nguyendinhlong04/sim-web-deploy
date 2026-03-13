"use client";

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

type CartDrawerContextType = {
  open: boolean;
  setOpen: (v: boolean) => void;
};

const CartDrawerContext = createContext<CartDrawerContextType>({
  open: false,
  setOpen: () => {},
});

export function useCartDrawer() {
  return useContext(CartDrawerContext);
}

export default function CartProvider({ children }: { children: ReactNode }) {
  const [open, setOpenRaw] = useState(false);
  const setOpen = useCallback((v: boolean) => setOpenRaw(v), []);

  return (
    <CartDrawerContext.Provider value={{ open, setOpen }}>
      {children}
    </CartDrawerContext.Provider>
  );
}
