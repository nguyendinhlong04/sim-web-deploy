"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";

export default function AdminLoginPage() {
  const { t } = useAdminLocale();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  return (
    <section className="mx-auto max-w-md space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-semibold text-gray-900">{t("login.title")}</h1>
      <form
        className="grid gap-4"
        onSubmit={async (event) => {
          event.preventDefault();
          await signIn("credentials", {
            email,
            password,
            callbackUrl: "/admin",
          });
        }}
      >
        <input
          className="rounded-md border border-gray-300 px-3 py-2 text-sm"
          placeholder={t("login.email")}
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <input
          className="rounded-md border border-gray-300 px-3 py-2 text-sm"
          placeholder={t("login.password")}
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <button
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
          type="submit"
        >
          {t("login.signIn")}
        </button>
      </form>
    </section>
  );
}
