"use client";

import { useAdminLocale } from "@/contexts/AdminLocaleContext";

export default function AdminLanguageToggle() {
  const { locale, setLocale } = useAdminLocale();

  return (
    <button
      type="button"
      onClick={() => setLocale(locale === "vi" ? "en" : "vi")}
      className="flex items-center gap-1 rounded-md border border-gray-200 px-2 py-1 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100"
    >
      <span>{locale === "vi" ? "🇻🇳" : "🇺🇸"}</span>
      <span>{locale === "vi" ? "VI" : "EN"}</span>
    </button>
  );
}
