"use client";

import MediaUploader from "@/components/admin/MediaUploader";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";

export default function AdminMediaPage() {
  const { t } = useAdminLocale();
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold text-gray-900">{t("media.title")}</h1>
      <MediaUploader />
    </section>
  );
}
