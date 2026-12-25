import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { Category } from "@/lib/simcard";

type Props = { categories: Category[]; current?: string };

export default function CategoryTabs({ categories, current }: Props) {
  const t = useTranslations("Shop");
  const locale = useLocale();
  const tabs = [{ key: undefined, name: t("all") }, ...categories];

  return (
    <nav className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
      {tabs.map(({ key, name }) => (
        <Link
          key={key ?? "all"}
          href={`/${locale}/san-pham${key ? `/${key}` : ""}`}
          prefetch={false}
          aria-current={key === current ? "page" : undefined}
          className={`shrink-0 rounded-[11px] px-4 py-2.5 text-sm font-medium transition-colors ${
            key === current
              ? "bg-accent text-white"
              : "bg-line-soft text-ink-2 hover:text-ink"
          }`}
        >
          {name}
        </Link>
      ))}
    </nav>
  );
}
