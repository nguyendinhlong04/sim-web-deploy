import { cache } from "react";
import { setRequestLocale } from "next-intl/server";

const signal = cache(() => {
  let ready = () => {};
  const isReady = new Promise<void>((resolve) => {
    ready = resolve;
  });
  return { ready, isReady };
});

/**
 * For pages whose folder (or a parent below [locale]) has its own not-found.tsx.
 * Next renders that file at the same time as the page, before the page has said
 * which language it is in; reading the locale too early makes the page fail.
 */
export function setPageLocale(locale: string) {
  setRequestLocale(locale);
  signal().ready();
}

/** Await this in such a not-found.tsx before reading the locale. */
export const pageLocaleReady = () => signal().isReady;
