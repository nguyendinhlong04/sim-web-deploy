"use client";

import { useAdminLocale } from "@/contexts/AdminLocaleContext";

export default function AdminDashboardPage() {
  const { t } = useAdminLocale();
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold text-gray-900">{t("dashboard.title")}</h1>
      <p className="text-sm text-gray-600">
        {t("dashboard.subtitle")}
      </p>
    </section>
  );
}
