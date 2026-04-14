"use client";

import Link from "next/link";
import { useState, useEffect, useCallback, useRef } from "react";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";

type MobileNavProps = {
  locale: string;
};

export default function MobileNav({ locale }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const t = useTranslations("Nav");
  const common = useTranslations("Common");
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
    { href: `/${locale}`, label: t("home"), icon: "🏠" },
    { href: `/${locale}/san-pham`, label: t("products"), icon: "🛍️", accent: "text-red-600" },
    { href: `/${locale}/dien`, label: t("electric"), icon: "⚡", accent: "text-orange-600" },
    { href: `/${locale}/sim-the`, label: t("sim"), icon: "📱", accent: "text-blue-600" },
    { href: `/${locale}/gioi-thieu`, label: t("about"), icon: "ℹ️" },
    { href: `/${locale}/tin-tuc`, label: t("news"), icon: "📰" },
    { href: `/${locale}/lien-he`, label: t("contact"), icon: "✉️" },
  ];

  const isActive = (href: string) =>
    pathname === href || (href !== `/${locale}` && pathname.startsWith(href));

  return (
    <>
      <button
        className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 bg-white transition-colors hover:bg-gray-50 active:bg-gray-100"
        onClick={() => setOpen((prev) => !prev)}
        type="button"
        aria-label="Toggle menu"
        aria-expanded={open}
      >
        <div className="flex w-5 flex-col items-center gap-[5px]">
          <span
            className={`block h-[2px] w-5 rounded-full bg-gray-700 transition-all duration-300 ${
              open ? "translate-y-[7px] rotate-45" : ""
            }`}
          />
          <span
            className={`block h-[2px] w-5 rounded-full bg-gray-700 transition-all duration-300 ${
              open ? "opacity-0" : ""
            }`}
          />
          <span
            className={`block h-[2px] w-5 rounded-full bg-gray-700 transition-all duration-300 ${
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
        className={`fixed left-0 right-0 z-50 border-b border-gray-200 bg-white shadow-lg transition-all duration-300 ease-out ${
          open
            ? "translate-y-0 opacity-100"
            : "-translate-y-full opacity-0"
        }`}
        style={{ top: 0 }}
      >
        {/* Panel header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3">
          <span className="text-sm font-semibold text-gray-800">{common("menu")}</span>
          <button
            onClick={close}
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800"
            aria-label="Close menu"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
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
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                isActive(link.href)
                  ? "bg-blue-50 font-semibold text-blue-700"
                  : `text-gray-700 hover:bg-gray-50 ${link.accent || ""}`
              }`}
              style={{
                animationDelay: open ? `${i * 40}ms` : "0ms",
              }}
            >
              <span className="text-base">{link.icon}</span>
              <span>{link.label}</span>
              {isActive(link.href) && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-blue-600" />
              )}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
