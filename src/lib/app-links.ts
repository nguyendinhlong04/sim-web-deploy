/** Opens the customer app; works in every released version. */
export const APP_SCHEME = "skymobile://";
export const ANDROID_PACKAGE = "jp.skymobile.app";
export const IOS_APP_ID = "BDVNKUZ9NN.jp.skymobile.app";

/** Screens of the customer app that show the same thing as a page here. */
export const appPath = {
  product: (id: number) => `shop/product/${id}`,
  news: (slug: string) => `community/news/${encodeURIComponent(slug)}`,
  event: (id: number | string) => `community/events/${encodeURIComponent(id)}`,
  spin: "spin",
};

/**
 * Referral code of the customer who shared the link ("SKY-ABC234"), added by
 * the app as `?ref=`. Null when it does not look like one.
 */
export function referralCode(raw: string | null | undefined): string | null {
  const code = raw?.trim().toUpperCase() ?? "";
  return /^[A-Z0-9][A-Z0-9-]{3,23}$/.test(code) ? code : null;
}

/** Address that opens `path` in the app on this phone. */
export function openAppUrl({
  path,
  ref,
  userAgent,
  storeUrl,
}: {
  path: string;
  ref: string | null;
  userAgent: string;
  storeUrl: string | null;
}): string {
  const target = ref ? `${path}?ref=${encodeURIComponent(ref)}` : path;
  // Browsers inside Facebook, Zalo, LINE… do not understand Android's intent
  // addresses, which elsewhere fall back to Google Play without the app.
  const insideApp = /; wv\)|FBAN|FBAV|Instagram|Zalo|Line\//i.test(userAgent);
  if (!/android/i.test(userAgent) || insideApp) return `${APP_SCHEME}${target}`;
  const fallback = storeUrl
    ? `S.browser_fallback_url=${encodeURIComponent(storeUrl)};`
    : "";
  return `intent://${target}#Intent;scheme=skymobile;package=${ANDROID_PACKAGE};${fallback}end`;
}
