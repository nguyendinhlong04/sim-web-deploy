/** Yen the way the customer app writes it: ¥1,234 in every language. */
export function yen(amount: number): string {
  const digits = Math.abs(amount).toLocaleString("en-US");
  return `${amount < 0 ? "-" : ""}¥${digits}`;
}

/** Dates in Japan time, in the customer app's format for each language. */
export function shopDate(iso: string, locale: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tokyo",
    day: "2-digit",
    month: locale === "en" ? "short" : "2-digit",
    year: "numeric",
  }).formatToParts(new Date(iso));
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  const [d, m, y] = [part("day"), part("month"), part("year")];
  if (locale === "ja") return `${y}/${m}/${d}`;
  return locale === "en" ? `${d} ${m} ${y}` : `${d}/${m}/${y}`;
}

/** Date and 24-hour time in Japan. */
export function shopDateTime(iso: string, locale: string): string {
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tokyo",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
  return `${shopDate(iso, locale)} ${time}`;
}

export function productPath(
  locale: string,
  product: { categoryKey: string; id: number },
): string {
  return `/${locale}/san-pham/${product.categoryKey}/${product.id}`;
}

/** Electricity has its own page, where plans are compared by usage. */
export function categoryPath(locale: string, key: string): string {
  return key === "electricity"
    ? `/${locale}/dien`
    : `/${locale}/san-pham/${key}`;
}
