"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";
import AdminLanguageToggle from "./AdminLanguageToggle";
import AdminChatBadge from "./chat/AdminChatBadge";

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
        className={`flex items-center gap-1 rounded-md px-3 py-1.5 text-sm transition-colors hover:bg-gray-100 hover:text-gray-900 ${
          isGroupActive
            ? "font-semibold text-blue-600"
            : "text-gray-600"
        }`}
      >
        {group.label}
        <svg
          className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 min-w-[180px] rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
          {group.items.map((item) => {
            if (item.custom) {
              return (
                <div
                  key={item.href}
                  className="px-1"
                >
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
                className={`block px-4 py-2 text-sm transition-colors hover:bg-gray-50 ${
                  isActive
                    ? "font-semibold text-blue-600 bg-blue-50"
                    : "text-gray-700 hover:text-gray-900"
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
        {
          label: t("nav.chat"),
          href: "/admin/chat",
          custom: <AdminChatBadge />,
        },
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
      <Link className="text-lg font-semibold text-blue-600" href="/admin">
        {t("nav.admin")}
      </Link>
      <nav className="flex items-center gap-1">
        {groups.map((group) => (
          <DropdownGroup key={group.key} group={group} pathname={pathname} />
        ))}
        <Link
          href="/admin/proxies"
          className={`rounded-md px-3 py-1.5 text-sm transition-colors hover:bg-gray-100 hover:text-gray-900 ${
            isProxyActive ? "font-semibold text-blue-600" : "text-gray-600"
          }`}
        >
          Proxy
        </Link>
        <Link
          href="/admin/settings"
          className={`rounded-md px-3 py-1.5 text-sm transition-colors hover:bg-gray-100 hover:text-gray-900 ${
            isSettingsActive
              ? "font-semibold text-blue-600"
              : "text-gray-600"
          }`}
        >
          {t("nav.settings")}
        </Link>
        <div className="ml-2 border-l border-gray-200 pl-2">
          <AdminLanguageToggle />
        </div>
      </nav>
    </>
  );
}
