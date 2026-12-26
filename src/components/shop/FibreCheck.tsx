"use client";

import { useState } from "react";
import { Wifi } from "lucide-react";
import HikariCoverage from "./HikariCoverage";

type Props = { providers: { id: number; name: string }[] };

/** Pick a fibre provider, then check whether it serves a postal code. */
export default function FibreCheck({ providers }: Props) {
  const [providerId, setProviderId] = useState(providers[0].id);

  return (
    <div className="rounded-[22px] border border-[#E7EBF4] bg-white p-5 sm:p-[30px]">
      <div className="mb-5 grid gap-3 md:grid-cols-3">
        {providers.map(({ id, name }) => {
          const active = id === providerId;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => setProviderId(id)}
              className={`flex min-w-0 items-center gap-4 rounded-[14px] border px-4 py-3.5 text-left transition ${
                active
                  ? "border-accent bg-accent/5"
                  : "border-[#E7EBF4] hover:border-accent/40"
              }`}
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] ${
                  active ? "bg-accent text-white" : "bg-line-soft text-ink-3"
                }`}
              >
                <Wifi className="h-6 w-6" strokeWidth={1.7} />
              </span>
              <span
                className={`min-w-0 text-sm font-bold ${active ? "text-accent" : "text-ink"}`}
              >
                {name}
              </span>
            </button>
          );
        })}
      </div>
      {/* The key clears the previous provider's answer. */}
      <HikariCoverage key={providerId} productId={providerId} />
    </div>
  );
}
