"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";

export default function AdminLoginPage() {
  const { t } = useAdminLocale();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  return (
    <div className="flex justify-center py-8 sm:py-[60px]">
      <div className="w-full max-w-[400px]">
        <div className="flex flex-col items-center text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-[13px] bg-accent">
            <span className="h-[15px] w-[15px] rounded bg-white" />
          </span>
          <h1 className="mt-[18px] text-[22px] font-semibold tracking-[-.02em]">
            {t("login.title")}
          </h1>
          <p className="mt-[7px] text-[13.5px] text-ink-3">
            {t("login.subtitle")}
          </p>
        </div>

        <form
          className="mt-7 flex flex-col gap-4 rounded-[20px] border border-[#ECEEF2] bg-white p-[30px] shadow-[0_20px_44px_-26px_rgba(16,24,40,.22)]"
          onSubmit={async (event) => {
            event.preventDefault();
            await signIn("credentials", {
              email,
              password,
              callbackUrl: "/admin",
            });
          }}
        >
          <div>
            <label
              className="mb-[7px] block text-[12.5px] font-semibold text-[#3F4754]"
              htmlFor="admin-login-email"
            >
              {t("login.email")}
            </label>
            <input
              id="admin-login-email"
              className="h-11 w-full rounded-[11px] border border-[#E2E5EA] px-3.5 text-sm text-[#0E1116] outline-none transition-colors placeholder:text-[#A6AEBB] focus:border-accent"
              placeholder={t("login.emailPlaceholder")}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div>
            <label
              className="mb-[7px] block text-[12.5px] font-semibold text-[#3F4754]"
              htmlFor="admin-login-password"
            >
              {t("login.password")}
            </label>
            <input
              id="admin-login-password"
              className="h-11 w-full rounded-[11px] border border-[#E2E5EA] px-3.5 text-sm text-[#0E1116] outline-none transition-colors placeholder:text-[#A6AEBB] focus:border-accent"
              placeholder="••••••••"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          <button
            className="mt-1.5 h-[46px] w-full rounded-[12px] bg-accent text-[14.5px] font-semibold text-white transition-colors hover:bg-accent-dark"
            type="submit"
          >
            {t("login.signIn")}
          </button>
        </form>

        <p className="mt-5 text-center font-mono text-[11px] text-[#A6AEBB]">
          {t("login.footer")}
        </p>
      </div>
    </div>
  );
}
