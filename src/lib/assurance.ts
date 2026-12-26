import type { ProductDetailData } from "@/lib/simcard";

/** Policies shown beside the price, in display order. */
export const ASSURANCES = ["trial", "warranty"] as const;

export type Assurance = {
  kind: (typeof ASSURANCES)[number];
  /** null = the text has no heading; show the name of the kind instead. */
  title: string | null;
  summary: string | null;
  details: string[];
};

const BULLET = /^(?:[-–*]\s+|[•・]\s*)/;
const SENTENCE_END = /[.!?:。！？：။]$/;

/**
 * Reads a policy the way the customer app does (src/features/shop/assurance.ts
 * in its repository): a short heading, one line that is always visible, then
 * the conditions.
 */
function parse(kind: Assurance["kind"], content: string): Assurance[] {
  const lines = content
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];
  const hasTitle =
    !BULLET.test(lines[0]) &&
    lines[0].length <= 60 &&
    !SENTENCE_END.test(lines[0]);
  const [summary = null, ...details] = lines
    .slice(hasTitle ? 1 : 0)
    .map((line) => line.replace(BULLET, ""));
  return [{ kind, title: hasTitle ? lines[0] : null, summary, details }];
}

export function assurancesOf(
  policies: ProductDetailData["policies"],
): Assurance[] {
  return ASSURANCES.flatMap((kind) =>
    policies
      .filter((p) => p.kind === kind)
      .flatMap((p) => parse(kind, p.content)),
  );
}
