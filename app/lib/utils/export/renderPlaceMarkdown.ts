import type { TableRow } from "@/app/lib/definitions/interfaces/export/SettingData";
import htmlToMarkdown from "./htmlToMarkdown";
import { escapeInline } from "./markdownText";

type Translator = (key: string) => string;

const text = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

export interface PlaceMarkdownInput {
  place: TableRow;
  /** The place it sits in; absent for a root. */
  parent?: TableRow | undefined;
  /** Its landmarks (`poi` rows whose `zoneId` is the place). */
  landmarks: TableRow[];
  t: Translator;
}

/**
 * One place as a readable page of the setting archive (SPEC-033 T3): its
 * title, its kind and the place it sits in, its description, then its
 * landmarks with their category and description. Places are edited on the
 * map rather than through the metadata layer, so their few fields are
 * written here; the structured row (`data/places.json`) has the rest —
 * coordinates, footprint, map settings — which mean nothing on paper.
 */
export default function renderPlaceMarkdown({
  place,
  parent,
  landmarks,
  t,
}: PlaceMarkdownInput): string {
  const blocks = [`# ${escapeInline(text(place.title))}`];

  const facts = [
    `- **${escapeInline(t("common.export.kind"))}:** ${escapeInline(
      t(`geography.placeKinds.${text(place.kind)}`)
    )}`,
  ];
  if (parent !== undefined) {
    facts.push(
      `- **${escapeInline(t("common.export.parent"))}:** ${escapeInline(text(parent.title))}`
    );
  }
  blocks.push(facts.join("\n"));

  const description = htmlToMarkdown(text(place.description));
  if (description !== "") blocks.push(description);

  if (landmarks.length > 0) {
    blocks.push(`## ${escapeInline(t("common.export.landmarks"))}`);
    for (const landmark of landmarks) {
      blocks.push(
        `### ${escapeInline(text(landmark.title))}`,
        `- **${escapeInline(t("common.export.category"))}:** ${escapeInline(
          t(`geography.poiCategories.${text(landmark.category)}`)
        )}`
      );
      const body = htmlToMarkdown(text(landmark.description));
      if (body !== "") blocks.push(body);
    }
  }

  return `${blocks.join("\n\n")}\n`;
}
