"use client";

import Link from "next/link";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";
import AdminLanguageToggle from "./AdminLanguageToggle";
import AdminChatBadge from "./chat/AdminChatBadge";

export default function AdminNav() {
  const { t } = useAdminLocale();

  return (
    <>
      <Link className="text-lg font-semibold text-blue-600" href="/admin">
        {t("nav.admin")}
      </Link>
      <nav className="flex items-center gap-4 text-sm text-gray-600">
        <Link href="/admin/landing">{t("nav.landing")}</Link>
        <Link href="/admin/about">{t("nav.about")}</Link>
        <Link href="/admin/orders">{t("nav.orders")}</Link>
        <Link href="/admin/sim-products">{t("nav.simProducts")}</Link>
        <Link href="/admin/categories">{t("nav.categories")}</Link>
        <Link href="/admin/products">{t("nav.products")}</Link>
        <Link href="/admin/posts">{t("nav.posts")}</Link>
        <Link href="/admin/comments">{t("nav.comments")}</Link>
        <AdminChatBadge />
        <Link href="/admin/campaigns">{t("nav.campaigns")}</Link>
        <Link href="/admin/analytics">{t("nav.analytics")}</Link>
        <Link href="/admin/media">{t("nav.media")}</Link>
        <Link href="/admin/settings">{t("nav.settings")}</Link>
        <AdminLanguageToggle />
      </nav>
    </>
  );
}
