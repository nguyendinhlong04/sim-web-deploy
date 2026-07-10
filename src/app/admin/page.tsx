"use client";

import Link from "next/link";
import {
  BarChart3,
  Building2,
  FileText,
  Image as ImageIcon,
  LayoutGrid,
  LayoutTemplate,
  MessageSquare,
  Monitor,
  Server,
  Settings,
  ShoppingBag,
  Smartphone,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";

type QuickLink = {
  href: string;
  labelKey: string;
  label?: string;
  descKey: string;
  icon: LucideIcon;
  tint: string;
};

type QuickGroup = {
  labelKey?: string;
  label?: string;
  links: QuickLink[];
};

const groups: QuickGroup[] = [
  {
    labelKey: "nav.shop",
    links: [
      {
        href: "/admin/orders",
        labelKey: "nav.orders",
        descKey: "dashboard.cards.orders",
        icon: ShoppingBag,
        tint: "bg-[#FFF6E8] text-[#B7791F]",
      },
      {
        href: "/admin/products",
        labelKey: "nav.products",
        descKey: "dashboard.cards.products",
        icon: Monitor,
        tint: "bg-accent/[.09] text-accent",
      },
      {
        href: "/admin/sim-products",
        labelKey: "nav.simProducts",
        descKey: "dashboard.cards.simProducts",
        icon: Smartphone,
        tint: "bg-accent/[.09] text-accent",
      },
      {
        href: "/admin/categories",
        labelKey: "nav.categories",
        descKey: "dashboard.cards.categories",
        icon: LayoutGrid,
        tint: "bg-[#EFF6FF] text-accent",
      },
    ],
  },
  {
    labelKey: "nav.content",
    links: [
      {
        href: "/admin/posts",
        labelKey: "nav.posts",
        descKey: "dashboard.cards.posts",
        icon: FileText,
        tint: "bg-[#F1EFFE] text-[#6D4FE0]",
      },
      {
        href: "/admin/comments",
        labelKey: "nav.comments",
        descKey: "dashboard.cards.comments",
        icon: MessageSquare,
        tint: "bg-[#F1EFFE] text-[#6D4FE0]",
      },
      {
        href: "/admin/media",
        labelKey: "nav.media",
        descKey: "dashboard.cards.media",
        icon: ImageIcon,
        tint: "bg-[#F1EFFE] text-[#6D4FE0]",
      },
    ],
  },
  {
    labelKey: "nav.pages",
    links: [
      {
        href: "/admin/landing",
        labelKey: "nav.landing",
        descKey: "dashboard.cards.landing",
        icon: LayoutTemplate,
        tint: "bg-[#EFF6FF] text-accent",
      },
      {
        href: "/admin/about",
        labelKey: "nav.about",
        descKey: "dashboard.cards.about",
        icon: Building2,
        tint: "bg-[#EFF6FF] text-accent",
      },
    ],
  },
  {
    labelKey: "nav.marketing",
    links: [
      {
        href: "/admin/campaigns",
        labelKey: "nav.campaigns",
        descKey: "dashboard.cards.campaigns",
        icon: TrendingUp,
        tint: "bg-[#EAFBF2] text-[#1F8A5B]",
      },
      {
        href: "/admin/analytics",
        labelKey: "nav.analytics",
        descKey: "dashboard.cards.analytics",
        icon: BarChart3,
        tint: "bg-[#EAFBF2] text-[#1F8A5B]",
      },
    ],
  },
  {
    labelKey: "dashboard.groupSystem",
    links: [
      {
        href: "/admin/settings",
        labelKey: "nav.settings",
        descKey: "dashboard.cards.settings",
        icon: Settings,
        tint: "bg-[#F3F4F6] text-[#5B6472]",
      },
      {
        href: "/admin/proxies",
        label: "Proxy",
        labelKey: "",
        descKey: "dashboard.cards.proxies",
        icon: Server,
        tint: "bg-[#F3F4F6] text-[#5B6472]",
      },
    ],
  },
];

export default function AdminDashboardPage() {
  const { t } = useAdminLocale();
  return (
    <section>
      <p className="font-mono text-[11px] uppercase tracking-[.14em] text-accent">
        {t("dashboard.eyebrow")}
      </p>
      <h1 className="mt-[11px] text-[28px] font-semibold tracking-[-.025em] text-[#0E1116]">
        {t("dashboard.title")}
      </h1>
      <p className="mt-2 text-[14.5px] text-ink-3">{t("dashboard.subtitle")}</p>

      {groups.map((group, gi) => (
        <div key={group.labelKey ?? group.label ?? gi}>
          <p
            className={`font-mono text-[11px] uppercase tracking-[.1em] text-[#9AA3B2] ${
              gi === 0 ? "mt-[34px]" : "mt-8"
            }`}
          >
            {group.label ?? t(group.labelKey as string)}
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {group.links.map(
              ({ href, labelKey, label, descKey, icon: Icon, tint }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex flex-col gap-3 rounded-[16px] border border-[#ECEEF2] bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-[0_14px_28px_-20px_rgba(16,24,40,.25)]"
                >
                  <span
                    className={`flex h-[38px] w-[38px] items-center justify-center rounded-[11px] ${tint}`}
                  >
                    <Icon size={19} strokeWidth={1.7} />
                  </span>
                  <span>
                    <span className="block text-[14.5px] font-semibold text-[#0E1116]">
                      {label ?? t(labelKey)}
                    </span>
                    <span className="mt-[3px] block text-xs text-[#8A93A3]">
                      {t(descKey)}
                    </span>
                  </span>
                </Link>
              )
            )}
          </div>
        </div>
      ))}
    </section>
  );
}
