export type DescriptionBlock = {
  type: "heading" | "item" | "text";
  text: string;
};

/** Markers staff type at the start of a line. "-" needs a space: "-5 °C" is text. */
const BULLET = /^(?:[-–*]\s+|[•・●✓✔]\s*)/;
const HEADING_MAX = 60;

/**
 * Splits a plain-text description the way the customer app does. A heading is a
 * short line without a full stop, directly followed by a bullet.
 */
export function descriptionBlocks(source: string): DescriptionBlock[] {
  const lines = source
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.map((line, i) => {
    if (BULLET.test(line))
      return { type: "item", text: line.replace(BULLET, "") };
    const heading =
      BULLET.test(lines[i + 1] ?? "") &&
      line.length <= HEADING_MAX &&
      !/[.!?…。！？]$/.test(line);
    return { type: heading ? "heading" : "text", text: line };
  });
}

const SUMMARY_MAX = 140;

/**
 * One line about a product for a shared link. Facebook keeps old posts as they
 * are, so lines with a price are left out.
 */
export function shareSummary(source: string | null): string | undefined {
  const facts = descriptionBlocks(source ?? "").filter(
    ({ type, text }) => type !== "heading" && !/[¥￥]|\d\s*(?:円|yen)/i.test(text),
  );
  let summary = "";
  for (const { text } of facts) {
    const next = summary ? `${summary} · ${text}` : text;
    if (next.length > SUMMARY_MAX) break;
    summary = next;
  }
  if (summary || facts.length === 0) return summary || undefined;
  const cut = facts[0].text.slice(0, SUMMARY_MAX);
  return `${cut.slice(0, cut.lastIndexOf(" ") + 1 || undefined).trimEnd()}…`;
}
