import type { ReactNode } from "react";
import { yen } from "@/lib/format";

/** White card with one row per price, as on the product pages. */
export function PriceCard({ children }: { children: ReactNode }) {
  return (
    <div className="divide-y divide-line-soft overflow-hidden rounded-card border border-[#E7EBF4] bg-white lg:border-accent/[.16] lg:bg-[#F6F9FF]">
      {children}
    </div>
  );
}

type RowProps = {
  label: string;
  price: number;
  /** "/month" after the price. */
  unit?: string;
  originalPrice: number | null;
  /** The price that decides, set larger and in the brand colour. */
  main?: boolean;
  children?: ReactNode;
};

export function PriceRow({
  label,
  price,
  unit,
  originalPrice,
  main,
  children,
}: RowProps) {
  return (
    <div className="px-5 py-[18px]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-mono text-[10.5px] uppercase tracking-[.04em] text-[#9AA3B2] lg:text-[11px] lg:text-ink-2">
            {label}
          </div>
          <div className="mt-[7px] flex flex-wrap items-baseline gap-2">
            <span
              // A new price fades in; amounts never count up.
              key={price}
              className={`swap text-[26px] font-semibold tracking-[-.02em] text-ink ${main ? "lg:text-[36px] lg:leading-none lg:text-accent" : "lg:text-[20px]"}`}
            >
              {yen(price)}
            </span>
            {unit && <span className="text-[13px] text-ink-2">{unit}</span>}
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
