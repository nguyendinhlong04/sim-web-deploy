/**
 * Client-safe labels for the "sold count" badge. Kept separate from
 * `./sold-count` (which pulls in the mssql server-only package) so this file
 * can be imported by client components without bloating the browser bundle.
 */

export const SOLD_LABELS: Record<string, string> = {
  vi: "Đã bán",
  en: "Sold",
  ja: "販売数",
  th: "ขายแล้ว",
  fil: "Nabenta",
  hi: "बिके",
  my: "ရောင်းပြီး",
  id: "Terjual",
  pt: "Vendidos",
};

export const NUMBER_LOCALE_MAP: Record<string, string> = {
  vi: "vi-VN",
  en: "en-US",
  ja: "ja-JP",
  th: "th-TH",
  fil: "fil-PH",
  hi: "hi-IN",
  my: "my-MM",
  id: "id-ID",
  pt: "pt-BR",
};
