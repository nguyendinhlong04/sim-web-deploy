"use client";

import MediaUploader from "@/components/admin/MediaUploader";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";

export default function AdminMediaPage() {
  const { t } = useAdminLocale();
  return (
    <section className="mx-auto w-full max-w-[900px]">
      <h1 className="text-2xl font-semibold tracking-[-.02em]">{t("media.title")}</h1>
      <p className="mt-2 text-[13.5px] text-[#8A93A3]">{t("media.subtitle")}</p>
      <MediaUploader />
    </section>
  );
}
