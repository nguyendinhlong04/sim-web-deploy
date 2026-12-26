"use client";

import Link from "next/link";
import { useState, useEffect, useCallback, useRef } from "react";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { navLinks } from "./nav-links";
import { categoryIcon } from "@/components/shop/category-icons";
import { categoryPath } from "@/lib/format";
import type { Category } from "@/lib/simcard";

type MobileNavProps = {
  locale: string;
  categories: Category[];
};

export default function MobileNav({ locale, categories }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const t = useTranslations("Nav");
  const common = useTranslations("Common");
  const shop = useTranslations("Shop");
  const pathname = usePathname();
  const menuRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    close();
  }, [pathname, close]);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const links = [
    // Electricity and SIM cards are among the categories below.
    ...navLinks(locale, t).filter(
      ({ href }) =>
        !categories.some(({ key }) => categoryPath(locale, key) === href),
    ),
    { href: `/${locale}/lien-he`, label: t("contact"), icon: "✉️" },
  ];

  const isActive = (link: { href: string; exact?: boolean }) =>
    pathname === link.href ||
    (!link.exact && pathname.startsWith(`${link.href}/`));

  return (
    <>
      <button
        className="relative flex h-10 w-10 items-center justify-center rounded-[11px] border border-[#E2E5EA] bg-white transition-colors hover:border-ink active:bg-line-soft"
        onClick={() => setOpen((prev) => !prev)}
        type="button"
        aria-label="Toggle menu"
        aria-expanded={open}
      >
        <div className="flex w-5 flex-col items-center gap-[5px]">
          <span
            className={`block h-[2px] w-5 rounded-full bg-ink transition-all duration-300 ${
              open ? "translate-y-[7px] rotate-45" : ""
            }`}
          />
          <span
            className={`block h-[2px] w-5 rounded-full bg-ink transition-all duration-300 ${
              open ? "opacity-0" : ""
            }`}
          />
          <span
            className={`block h-[2px] w-5 rounded-full bg-ink transition-all duration-300 ${
              open ? "-translate-y-[7px] -rotate-45" : ""
            }`}
          />
        </div>
      </button>

      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/30 backdrop-blur-sm transition-opacity duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        style={{ top: 0, left: 0 }}
        onClick={close}
      />

      {/* Dropdown panel */}
      <div
        ref={menuRef}
        className={`fixed left-0 right-0 z-50 max-h-dvh overflow-y-auto border-b border-line bg-white shadow-pop transition-all duration-300 ease-out ${
          open ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0"
        }`}
        style={{ top: 0 }}
      >
        {/* Panel header */}
        <div className="flex items-center justify-between border-b border-line-soft px-5 py-3">
          <span className="font-mono text-xs font-semibold uppercase tracking-[.08em] text-ink-3">
            {common("menu")}
          </span>
          <button
            onClick={close}
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-line-soft hover:text-ink"
            aria-label="Close menu"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>

        {/* Nav links */}
        <nav className="px-3 py-2">
          {links.map((link, i) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={close}
              className={`flex items-center gap-3 rounded-[9px] px-3 py-2.5 text-sm transition-colors ${
                isActive(link)
                  ? "bg-accent/[.07] font-semibold text-accent"
                  : "font-medium text-ink-2 hover:bg-[#F7F8FA]"
              }`}
              style={{
                animationDelay: open ? `${i * 40}ms` : "0ms",
              }}
            >
              <span className="text-base">{link.icon}</span>
              <span>{link.label}</span>
              {isActive(link) && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-accent" />
              )}
            </Link>
          ))}
        </nav>

        <nav
          aria-label={shop("categories")}
          className="border-t border-line-soft px-3 pb-4 pt-3"
        >
          <div className="px-3 pb-1.5 font-mono text-xs font-semibold uppercase tracking-[.08em] text-ink-3">
            {shop("categories")}
          </div>
          <div className="grid grid-cols-2">
            {categories.map(({ key, name }) => {
              const Icon = categoryIcon(key);
              const href = categoryPath(locale, key);
              return (
                <Link
                  key={key}
                  href={href}
                  prefetch={false}
                  onClick={close}
                  className={`flex min-w-0 items-center gap-2.5 rounded-[9px] px-3 py-2.5 text-sm transition-colors ${
                    isActive({ href })
                      ? "bg-accent/[.07] font-semibold text-accent"
                      : "font-medium text-ink-2 hover:bg-[#F7F8FA]"
                  }`}
                >
                  <Icon
                    className="h-[18px] w-[18px] shrink-0 text-accent"
                    strokeWidth={1.8}
                  />
                  <span className="min-w-0">{name}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </>
  );
}
