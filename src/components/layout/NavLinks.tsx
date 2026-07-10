"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavLinkItem = {
  href: string;
  label: string;
  exact?: boolean;
};

export default function NavLinks({ links }: { links: NavLinkItem[] }) {
  const pathname = usePathname() || "";

  const isActive = (item: NavLinkItem) =>
    item.exact
      ? pathname === item.href || pathname === `${item.href}/`
      : pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <nav className="hidden items-center gap-[30px] lg:flex">
      {links.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          prefetch={false}
          className={`text-[14.5px] transition-colors ${
            isActive(item)
              ? "font-semibold text-ink"
              : "font-medium text-ink-2 hover:text-ink"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
