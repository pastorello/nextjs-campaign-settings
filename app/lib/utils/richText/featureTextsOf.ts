import type ListItem from "@/app/lib/definitions/interfaces/ListItem";

/**
 * The formatted text of the rows' inline features (SPEC-021 T4/T5), resolved
 * with the rows' formatted fields so a link in a feature resolves too.
 */
export default function featureTextsOf(items: readonly ListItem[]): string[] {
  return items.flatMap((item) =>
    Array.isArray(item.features)
      ? (item.features as { text?: unknown }[])
          .map((feature) => feature.text)
          .filter((text): text is string => typeof text === "string")
      : []
  );
}
