import { locales, defaultLocale, type Locale } from "@/i18n/routing";

// The real public domain. The apex skymobile.jp 307-redirects to www, so this
// www origin is the canonical one that actually serves 200s.
const PRIMARY_DOMAIN = "https://www.skymobile.jp";

/**
 * Absolute site origin, no trailing slash. Uses NEXT_PUBLIC_SITE_URL when it is
 * a real public domain, but ignores Vercel's internal *.vercel.app host (and a
 * missing value) so canonical / hreflang / sitemap URLs always use the public
 * domain regardless of how the Vercel env var is configured.
 */
function resolveSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return PRIMARY_DOMAIN;
  try {
    if (new URL(raw).host.endsWith(".vercel.app")) return PRIMARY_DOMAIN;
  } catch {
    return PRIMARY_DOMAIN;
  }
  return raw;
}

export const SITE_URL = resolveSiteUrl().replace(/\/+$/, "");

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

export type ShareKind = "product" | "news" | "event";

/**
 * Share picture of one product, article or event. Facebook keeps a picture for
 * as long as its address stays the same, so `content` (everything drawn on it)
 * goes into the address.
 */
export function shareImage(
  kind: ShareKind,
  locale: string,
  id: string | number,
  content: (string | null | undefined)[],
) {
  let hash = 5381;
  for (const char of content.join("|"))
    hash = (Math.imul(hash, 33) ^ char.codePointAt(0)!) >>> 0;
  return {
    url: absoluteUrl(
      `/api/og/share/${kind}/${locale}/${encodeURIComponent(id)}?v=${hash.toString(36)}`,
    ),
    width: 1200,
    height: 630,
  };
}

/** Share image (logo and product photos) for "home" or a product category. */
export function ogImage(group = "home"): string {
  return absoluteUrl(`/api/og/${group}`);
}
