"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useLocale } from "next-intl";
import { usePathname } from "next/navigation";
import { categoryIcon } from "@/components/shop/category-icons";
import { categoryPath } from "@/lib/format";
import type { Category } from "@/lib/simcard";

type NavLinkItem = {
  href: string;
  label: string;
  exact?: boolean;
  hasCategories?: boolean;
};

type Props = { links: NavLinkItem[]; categories: Category[] };

export default function NavLinks({ links, categories }: Props) {
  const pathname = usePathname() || "";
  const locale = useLocale();
  const [open, setOpen] = useState(false);

  const isActive = (item: NavLinkItem) =>
    item.exact
      ? pathname === item.href || pathname === `${item.href}/`
      : pathname === item.href || pathname.startsWith(`${item.href}/`);

  const link = (item: NavLinkItem) => (
    <Link
      key={item.href}
      href={item.href}
      prefetch={false}
      aria-expanded={item.hasCategories ? open : undefined}
      onClick={() => setOpen(false)}
      className={`flex items-center gap-1 whitespace-nowrap text-[14.5px] transition-colors ${
        isActive(item)
          ? "font-semibold text-ink"
          : "font-medium text-ink-2 hover:text-ink"
      }`}
    >
      {item.label}
      {item.hasCategories && (
        <ChevronDown
          className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
          strokeWidth={2}
        />
      )}
    </Link>
  );

  return (
    <nav
      className={`hidden items-center xl:flex ${locale === "my" ? "gap-3.5" : "gap-[26px]"}`}
    >
      {links.map((item) =>
        item.hasCategories ? (
          <div
            key={item.href}
            className="relative"
            onMouseEnter={() => setOpen(true)}
            onMouseLeave={() => setOpen(false)}
            onFocus={(e) => {
              if (e.target.matches(":focus-visible")) setOpen(true);
            }}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpen(false);
            }}
          >
            {link(item)}
            {open && (
              // The padding keeps the pointer inside on its way to the list.
              <div className="pop absolute -left-5 top-full origin-top-left z-50 pt-4">
                <div className="grid w-[460px] grid-cols-2 gap-1 rounded-[18px] border border-line bg-white p-3 shadow-pop">
                  {categories.map(({ key, name }) => {
                    const Icon = categoryIcon(key);
                    return (
                      <Link
                        key={key}
                        href={categoryPath(locale, key)}
                        prefetch={false}
                        onClick={() => setOpen(false)}
                        className="flex min-w-0 items-center gap-3 rounded-[12px] px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-accent/[.06]"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-accent/[.08] text-accent">
                          <Icon
                            className="h-[18px] w-[18px]"
                            strokeWidth={1.8}
                          />
                        </span>
                        <span className="min-w-0 leading-[1.3]">{name}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          link(item)
        ),
      )}
    </nav>
  );
}
