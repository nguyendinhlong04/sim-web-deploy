import type { ReactNode } from "react";
import { yen } from "@/lib/format";

/** White card with one row per price, as on the product pages. */
export function PriceCard({ children }: { children: ReactNode }) {
  return (
    <div className="divide-y divide-line-soft overflow-hidden rounded-card border border-[#ECEEF2] bg-white">
      {children}
    </div>
  );
}

type RowProps = {
  label: string;
  price: number;
  originalPrice: number | null;
  children?: ReactNode;
};

export function PriceRow({ label, price, originalPrice, children }: RowProps) {
  return (
    <div className="px-5 py-[18px]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-mono text-[10.5px] uppercase tracking-[.04em] text-[#9AA3B2]">
            {label}
          </div>
          <div className="mt-[7px] flex flex-wrap items-baseline gap-2">
            <span className="text-[26px] font-semibold tracking-[-.02em] text-ink">
              {yen(price)}
            </span>
            {originalPrice !== null && (
              <s className="text-[13px] text-[#A6AEBB]">{yen(originalPrice)}</s>
            )}
          </div>
        </div>
        {originalPrice !== null && originalPrice > price && (
          <span className="rounded-[7px] bg-accent/[.09] px-[9px] py-1 font-mono text-xs font-semibold text-accent">
            -{Math.round((1 - price / originalPrice) * 100)}%
          </span>
        )}
      </div>
      {children}
    </div>
  );
}
