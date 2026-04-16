"use client";

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";

import enMessages from "@/messages/admin/en.json";
import viMessages from "@/messages/admin/vi.json";

type AdminLocale = "vi" | "en";

type Messages = typeof enMessages;

const dictionaries: Record<AdminLocale, Messages> = {
  en: enMessages,
  vi: viMessages,
};

type AdminLocaleContextType = {
  locale: AdminLocale;
  setLocale: (locale: AdminLocale) => void;
  t: (key: string) => string;
};

const AdminLocaleContext = createContext<AdminLocaleContextType | null>(null);

const STORAGE_KEY = "admin-locale";

function resolve(obj: Record<string, unknown>, path: string): string {
  const keys = path.split(".");
  let current: unknown = obj;
  for (const key of keys) {
    if (current && typeof current === "object" && key in current) {
      current = (current as Record<string, unknown>)[key];
    } else {
      return path;
    }
  }
  return typeof current === "string" ? current : path;
}

export function AdminLocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<AdminLocale>("vi");

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "vi") {
      setLocaleState(stored);
    }
  }, []);

  const setLocale = useCallback((newLocale: AdminLocale) => {
    setLocaleState(newLocale);
    localStorage.setItem(STORAGE_KEY, newLocale);
  }, []);

  const t = useCallback(
    (key: string): string => {
      return resolve(dictionaries[locale] as unknown as Record<string, unknown>, key);
    },
    [locale],
  );

  return (
    <AdminLocaleContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </AdminLocaleContext.Provider>
  );
}

export function useAdminLocale() {
  const ctx = useContext(AdminLocaleContext);
  if (!ctx) {
    throw new Error("useAdminLocale must be used within AdminLocaleProvider");
  }
  return ctx;
}
