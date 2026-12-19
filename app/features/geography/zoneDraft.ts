/** What the place edit panel holds while the DM types. */
export interface ZoneDraft {
  name: string;
  notes: string;
  image: number | null;
  aliases: string;
}

export function toZoneDraft(stored: {
  title: string;
  description: string | null;
  imageId: number | null;
  searchAliases: string | null;
}): ZoneDraft {
  return {
    name: stored.title,
    notes: stored.description ?? "",
    image: stored.imageId,
    aliases: stored.searchAliases ?? "",
  };
}

/**
 * The `updateZoneDetails` input for a draft. An emptied description is
 * `null`, never `""` (the meta refuses the empty string). Aliases are always
 * sent: the action normalises them (SPEC-043 §5.1). The picture only when it
 * changed: an absent key leaves it alone (SPEC-020 T3).
 */
export function zoneDetailsInput(
  placeId: number,
  draft: ZoneDraft,
  storedImageId: number | null
) {
  const notes = draft.notes.trim();
  return {
    id: placeId,
    title: draft.name.trim(),
    description: notes === "" ? null : notes,
    searchAliases: draft.aliases,
    ...(draft.image !== storedImageId && { imageId: draft.image }),
  };
}
