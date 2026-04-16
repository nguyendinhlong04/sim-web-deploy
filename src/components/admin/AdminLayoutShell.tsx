"use client";

import SessionWrapper from "@/components/admin/SessionWrapper";
import { AdminLocaleProvider } from "@/contexts/AdminLocaleContext";
import AdminNav from "@/components/admin/AdminNav";

export default function AdminLayoutShell({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <SessionWrapper>
      <AdminLocaleProvider>
        <div className="min-h-screen bg-gray-50">
          <header className="border-b border-gray-200 bg-white">
            <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
              <AdminNav />
            </div>
          </header>
          <main className="mx-auto w-full max-w-6xl px-6 py-8">{children}</main>
        </div>
      </AdminLocaleProvider>
    </SessionWrapper>
  );
}
