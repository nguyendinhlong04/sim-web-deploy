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
        <div className="min-h-screen bg-[#F6F7FA] text-[#0E1116]">
          <header className="border-b border-[#E9EBF0] bg-white">
            <div className="mx-auto flex h-[60px] w-full max-w-[1360px] items-center justify-between px-4 sm:px-7">
              <AdminNav />
            </div>
          </header>
          <main className="mx-auto w-full max-w-[1360px] px-4 py-10 sm:px-7">
            {children}
          </main>
        </div>
      </AdminLocaleProvider>
    </SessionWrapper>
  );
}
