"use client";

import { useState } from "react";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";

export default function MediaUploader() {
  const { t } = useAdminLocale();
  const [status, setStatus] = useState("");

  const handleUpload = async (file: File) => {
    setStatus(t("common.uploading"));
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      setStatus(t("common.uploadFailed"));
      return;
    }

    const data = await response.json();
    setStatus(data.url ? t("media.uploaded") : t("media.uploadComplete"));
  };

  return (
    <div className="space-y-4 rounded-md border border-dashed border-gray-300 bg-white p-6 text-sm text-gray-500">
      <input
        accept="image/*"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            void handleUpload(file);
          }
        }}
        type="file"
      />
      <p>{status || t("media.uploadImages")}</p>
    </div>
  );
}
