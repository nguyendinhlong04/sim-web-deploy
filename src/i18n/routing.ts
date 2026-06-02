export const locales = ["vi", "en", "ja", "th", "fil", "hi", "my", "id", "pt"] as const;

export type Locale = (typeof locales)[number];

// Fallback language when the visitor's browser language matches none of the
// supported locales. Japanese is the primary audience, so unknown visitors
// land on the Japanese site. Browser-language matching (Accept-Language) still
// takes priority and is handled by next-intl middleware + the root redirect.
export const defaultLocale: Locale = "ja";
