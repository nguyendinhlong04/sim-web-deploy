/**
 * The list endpoint has no carrier, data or voice fields, but staff write all
 * three in every SIM name ("Docomo Data SIM + Voice – 3GB/Month"). Only used
 * for labels and filters; anything not found is left out.
 */
const CARRIERS = ["SoftBank", "Docomo", "Rakuten", "AU", "UQ"];

export function simFacts(name: string) {
  return {
    carrier:
      CARRIERS.find((c) => new RegExp(`\\b${c}\\b`, "i").test(name)) ?? null,
    data: name.match(/\d+\s?GB/i)?.[0] ?? null,
    voice: /voice/i.test(name),
  };
}
