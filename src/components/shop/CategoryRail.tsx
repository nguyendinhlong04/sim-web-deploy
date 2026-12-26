import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { categoryIcon } from "./category-icons";
import { categoryPath } from "@/lib/format";
import type { Category } from "@/lib/simcard";

type Props = { categories: Category[]; current: string };

/** Every category side by side, as at the top of the app's product list. */
export default function CategoryRail({ categories, current }: Props) {
  const t = useTranslations("Shop");
  const locale = useLocale();

  return (
    <nav
      aria-label={t("categories")}
      className="scrollbar-none -mx-4 mt-7 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0"
    >
      {categories
        .filter((c) => c.productCount > 0)
        .map(({ key, name }) => {
          const Icon = categoryIcon(key);
          const active = key === current;
          return (
            <Link
              key={key}
              href={categoryPath(locale, key)}
              prefetch={false}
              aria-current={active ? "page" : undefined}
              className={`flex shrink-0 items-center gap-2 rounded-[11px] border px-3.5 py-2.5 text-[13.5px] transition-colors ${
                active
                  ? "border-accent bg-accent font-semibold text-white"
                  : "border-line bg-white font-medium text-ink-2 hover:border-ink"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
              {name}
            </Link>
          );
        })}
    </nav>
  );
}
