"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";
import AdminLanguageToggle from "./AdminLanguageToggle";

interface NavItem {
  label: string;
  href: string;
  custom?: React.ReactNode;
}

interface NavGroup {
  key: string;
  label: string;
  items: NavItem[];
}

function DropdownGroup({
  group,
  pathname,
}: {
  group: NavGroup;
  pathname: string | null;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>();

  const isGroupActive = group.items.some(
    (item) => pathname && pathname.startsWith(item.href)
  );

  const handleEnter = useCallback(() => {
    clearTimeout(timeoutRef.current);
    setOpen(true);
  }, []);

  const handleLeave = useCallback(() => {
    timeoutRef.current = setTimeout(() => setOpen(false), 150);
  }, []);

  useEffect(() => {
    return () => clearTimeout(timeoutRef.current);
  }, []);

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-[5px] rounded-[10px] px-[13px] py-[9px] text-[13.5px] transition-colors hover:bg-[#F5F6F9] ${
          isGroupActive ? "font-semibold text-accent" : "font-medium text-ink-2"
        }`}
      >
        {group.label}
        <svg
          className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2.2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1.5 w-[190px] rounded-[13px] border border-[#E9EBF0] bg-white p-1.5 shadow-[0_20px_44px_-18px_rgba(16,24,40,.28)]">
          {group.items.map((item) => {
            if (item.custom) {
              return (
                <div key={item.href} className="px-1">
                  {item.custom}
                </div>
              );
            }
            const isActive = pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`block rounded-[9px] px-[11px] py-[9px] text-[13.5px] transition-colors ${
                  isActive
                    ? "bg-accent/[.07] font-semibold text-accent"
                    : "font-medium text-[#3F4754] hover:bg-[#F5F6F9]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AdminNav() {
  const { t } = useAdminLocale();
  const pathname = usePathname();

  const groups: NavGroup[] = [
    {
      key: "pages",
      label: t("nav.pages"),
      items: [
        { label: t("nav.landing"), href: "/admin/landing" },
        { label: t("nav.about"), href: "/admin/about" },
      ],
    },
    {
      key: "shop",
      label: t("nav.shop"),
      items: [
        { label: t("nav.orders"), href: "/admin/orders" },
        { label: t("nav.simProducts"), href: "/admin/sim-products" },
        { label: t("nav.categories"), href: "/admin/categories" },
        { label: t("nav.products"), href: "/admin/products" },
      ],
    },
    {
      key: "content",
      label: t("nav.content"),
      items: [
        { label: t("nav.posts"), href: "/admin/posts" },
        { label: t("nav.comments"), href: "/admin/comments" },
      ],
    },
    {
      key: "marketing",
      label: t("nav.marketing"),
      items: [
        { label: t("nav.campaigns"), href: "/admin/campaigns" },
        { label: t("nav.analytics"), href: "/admin/analytics" },
        { label: t("nav.media"), href: "/admin/media" },
      ],
    },
  ];

  const isSettingsActive = pathname?.startsWith("/admin/settings");
  const isProxyActive = pathname?.startsWith("/admin/proxies");

  return (
    <>
      <div className="flex min-w-0 items-center gap-[26px]">
        <Link className="flex shrink-0 items-center gap-[9px]" href="/admin">
          <span className="flex h-[26px] w-[26px] items-center justify-center rounded-lg bg-accent">
            <span className="h-[9px] w-[9px] rounded-[3px] bg-white" />
          </span>
          <span className="text-[15px] font-semibold tracking-[-.02em] text-[#0E1116]">
            {t("nav.admin")}
          </span>
          <span className="rounded-[5px] border border-line px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-ink-3">
            ADMIN
          </span>
        </Link>
        <nav className="flex items-center gap-0.5 overflow-x-auto scrollbar-none">
          {groups.map((group) => (
            <DropdownGroup key={group.key} group={group} pathname={pathname} />
          ))}
          <Link
            href="/admin/proxies"
            className={`rounded-[10px] px-[13px] py-[9px] text-[13.5px] transition-colors hover:bg-[#F5F6F9] ${
              isProxyActive ? "font-semibold text-accent" : "font-medium text-ink-2"
            }`}
          >
            Proxy
          </Link>
        </nav>
      </div>
      <div className="flex shrink-0 items-center gap-3.5">
        <Link
          href="/admin/settings"
          className={`rounded-[10px] px-[13px] py-[9px] text-[13.5px] transition-colors hover:bg-[#F5F6F9] ${
            isSettingsActive ? "font-semibold text-accent" : "font-medium text-ink-2"
          }`}
        >
          {t("nav.settings")}
        </Link>
        <div className="h-5 w-px bg-[#E9EBF0]" />
        <AdminLanguageToggle />
      </div>
    </>
  );
}
