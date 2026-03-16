import { AreaCheckResultStatus } from "@/lib/area-check/types";

export function normalizePostalCode(input: string): string {
  return input.replace(/[^0-9]/g, "").slice(0, 7);
}

export function normalizeText(input: string): string {
  return input.replace(/\s+/g, " ").trim();
}

export function mapResultStatus(text: string): AreaCheckResultStatus {
  const normalized = normalizeText(text);

  if (
    normalized.includes("提供エリアです") ||
    normalized.includes("ご利用いただけます") ||
    normalized.includes("お申し込みいただけます")
  ) {
    return "AVAILABLE";
  }

  if (
    normalized.includes("提供エリア外") ||
    normalized.includes("ご利用いただけません") ||
    normalized.includes("対象外")
  ) {
    return "UNAVAILABLE";
  }

  return "UNKNOWN";
}
