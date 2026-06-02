import { locales, defaultLocale, type Locale } from "@/i18n/routing";

/**
 * Absolute site origin, no trailing slash. Override per-environment with
 * NEXT_PUBLIC_SITE_URL; falls back to the production domain so canonical /
 * hreflang / sitemap URLs stay correct even if the env var is missing on Vercel.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://skymobile.jp"
).replace(/\/+$/, "");

/** Build an absolute URL from a root-relative path (e.g. "/ja/san-pham"). */
export function absoluteUrl(path = ""): string {
  if (!path) return SITE_URL;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * Map a locale code to an Open Graph `language_TERRITORY` tag.
 * Falls back to the bare language code when no territory is mapped.
 */
const OG_LOCALE: Record<Locale, string> = {
  vi: "vi_VN",
  en: "en_US",
  ja: "ja_JP",
  th: "th_TH",
  fil: "fil_PH",
  hi: "hi_IN",
  my: "my_MM",
  id: "id_ID",
  pt: "pt_BR",
};

export function ogLocale(locale: string): string {
  return OG_LOCALE[locale as Locale] ?? locale;
}

/**
 * Build `canonical` + `hreflang` language alternates for a locale-prefixed page.
 * `path` is the route WITHOUT the locale prefix ("" for home, "/san-pham", ...).
 * `x-default` points at the fallback locale (Japanese) so search engines send
 * unmatched-language visitors to the same place the app does.
 */
export function localizedAlternates(locale: string, path = "") {
  const languages: Record<string, string> = {};
  for (const l of locales) {
    languages[l] = absoluteUrl(`/${l}${path}`);
  }
  languages["x-default"] = absoluteUrl(`/${defaultLocale}${path}`);

  return {
    canonical: absoluteUrl(`/${locale}${path}`),
    languages,
  };
}
