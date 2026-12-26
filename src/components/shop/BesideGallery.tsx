"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { BESIDE_ID } from "./beside";

/**
 * Keeps the purchase card short on wide screens by moving its content under the
 * gallery. On phones it stays in place.
 */
export default function BesideGallery({ children }: { children: ReactNode }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1024px)");
    const update = () =>
      setSlot(wide.matches ? document.getElementById(BESIDE_ID) : null);
    update();
    wide.addEventListener("change", update);
    return () => wide.removeEventListener("change", update);
  }, []);

  return slot ? (
    createPortal(children, slot)
  ) : (
    <div className="lg:hidden">{children}</div>
  );
}
