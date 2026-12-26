import { CalendarCheck, ChevronDown, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Assurance } from "@/lib/assurance";

const ICONS = { trial: CalendarCheck, warranty: ShieldCheck };

/** Trial and warranty: the promise is always visible, conditions on tap. */
export default function AssuranceCard({ items }: { items: Assurance[] }) {
  const t = useTranslations("Shop");
  if (items.length === 0) return null;

  return (
    <div className="mt-4 divide-y lg:mt-0 divide-line-soft overflow-hidden rounded-[18px] border border-[#E7EBF4] bg-white">
      {items.map((item) => {
        const Icon = ICONS[item.kind];
        const head = (
          <>
            <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] bg-accent/[.08] text-accent">
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14.5px] font-semibold leading-[1.35] text-ink">
                {item.title ?? t(item.kind)}
              </span>
              {item.summary && (
                <span className="mt-1 block text-[13px] leading-[1.5] text-ink-2">
                  {item.summary}
                </span>
              )}
            </span>
          </>
        );
        const row = "flex items-start gap-3 px-4 py-3.5";
        const key = `${item.kind}-${item.title}`;
        if (item.details.length === 0) {
          return (
            <div key={key} className={row}>
              {head}
            </div>
          );
        }
        return (
          <details key={key} className="group">
            <summary
              className={`${row} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
            >
              {head}
              <ChevronDown
                className="mt-1 h-5 w-5 shrink-0 text-[#9AA3B2] transition-transform group-open:rotate-180"
                strokeWidth={2}
              />
            </summary>
            <ul className="list-disc space-y-1.5 pb-4 pl-[76px] pr-4 text-[13px] leading-[1.55] text-ink-2 marker:text-[#C2CAD6]">
              {item.details.map((detail) => (
                <li key={detail}>{detail}</li>
              ))}
            </ul>
          </details>
        );
      })}
    </div>
  );
}
