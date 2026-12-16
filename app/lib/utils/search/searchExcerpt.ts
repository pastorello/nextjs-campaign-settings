import richTextToPlainText from "@/app/lib/utils/richText/richTextToPlainText";

/** About a line and a half of a search result row (SPEC-038 §5.3). */
export const SEARCH_EXCERPT_LENGTH = 140;

/**
 * The first ~140 characters of a record's description as plain text, for a
 * search result's preview (SPEC-038 T3): markup removed through
 * `richTextToPlainText`, whitespace collapsed, and cut at the last whole
 * word with an ellipsis. `undefined` when there is no description, so the
 * row draws no blank line.
 *
 * Read for display only: search still matches names and titles, never this
 * (CLAUDE.md, 2026-09-19).
 */
export default function searchExcerpt(
  description: string | null | undefined
): string | undefined {
  if (!description) return undefined;
  const text = richTextToPlainText(description).replace(/\s+/g, " ").trim();
  if (text.length === 0) return undefined;
  if (text.length <= SEARCH_EXCERPT_LENGTH) return text;
  const cut = text.slice(0, SEARCH_EXCERPT_LENGTH + 1);
  const lastSpace = cut.lastIndexOf(" ");
  const head = lastSpace > 0 ? cut.slice(0, lastSpace) : cut.slice(0, -1);
  return `${head.replace(/[\s,.;:]+$/, "")}…`;
}
