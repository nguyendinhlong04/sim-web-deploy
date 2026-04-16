"use client";

import AnalyticsChart from "@/components/admin/AnalyticsChart";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";

export default function AdminAnalyticsPage() {
  const { t } = useAdminLocale();
  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">{t("analytics.title")}</h1>
        <p className="text-sm text-gray-500">
          {t("analytics.subtitle")}
        </p>
      </div>
      <AnalyticsChart />
    </section>
  );
}
