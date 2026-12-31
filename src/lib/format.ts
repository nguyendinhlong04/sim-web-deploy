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

/** "17/01/2027 18:00 – 20:30"; both dates when it ends on another day. */
export function eventTime(
  event: { startsAt: string; endsAt: string | null },
  locale: string,
): string {
  const start = shopDateTime(event.startsAt, locale);
  if (!event.endsAt) return start;
  const end = shopDateTime(event.endsAt, locale);
  const sameDay =
    shopDate(event.startsAt, locale) === shopDate(event.endsAt, locale);
  return `${start} – ${sameDay ? end.slice(-5) : end}`;
}

/** Month, day and weekday in Japan, for a calendar page. */
export function calendarDay(iso: string, locale: string) {
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(`${locale}-u-ca-gregory-nu-latn`, {
      timeZone: "Asia/Tokyo",
      ...options,
    }).format(new Date(iso));
  const capital = (text: string) =>
    text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
  return {
    month: capital(part({ month: "long" })),
    date: part({ day: "numeric" }).replace(/\D/g, ""),
    weekday: capital(part({ weekday: "long" })),
  };
}

export function jobPath(locale: string, id: number | string): string {
  return `/${locale}/tuyen-dung/${encodeURIComponent(id)}`;
}

/** Country name in the reader's language, from a two-letter code. */
export function countryName(code: string, locale: string): string {
  const upper = code.toUpperCase();
  return new Intl.DisplayNames([locale], { type: "region" }).of(upper) ?? upper;
}

export function eventPath(locale: string, id: number | string): string {
  return `/${locale}/su-kien/${encodeURIComponent(id)}`;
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
