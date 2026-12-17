import richTextToPlainText from "./richTextToPlainText";

/**
 * The first non-blank line of a formatted text, as plain text, for a list's
 * preview (SPEC-039 §5.2.3); `null` when there is none.
 */
export default function richTextFirstLine(body: string | null): string | null {
  if (body === null) return null;
  const line = richTextToPlainText(body)
    .split("\n")
    .map((part) => part.trim())
    .find((part) => part !== "");
  return line ?? null;
}
