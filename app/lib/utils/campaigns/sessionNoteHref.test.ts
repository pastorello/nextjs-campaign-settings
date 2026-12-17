import { describe, expect, it } from "vitest";

import sessionNoteHref from "./sessionNoteHref";

describe("sessionNoteHref (SPEC-039 T4)", () => {
  const note = { noteId: 7, campaignId: 3 };

  it("opens the DM's entry on its campaign's Note tab", () => {
    expect(sessionNoteHref("dnd5e", "dm", note)).toBe(
      "/dashboard/dnd5e/campaign/3?tab=notes&note=7#session-note-7"
    );
  });

  it("opens the player's entry on their Diario page", () => {
    expect(sessionNoteHref("daggerheart", "player", note)).toBe(
      "/dashboard/daggerheart/diary?note=7#session-note-7"
    );
  });
});
