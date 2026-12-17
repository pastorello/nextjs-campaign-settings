import { beforeEach, describe, expect, it, vi } from "vitest";

const { getVisibilityScope, fetchSessionMentions } = vi.hoisted(() => ({
  getVisibilityScope: vi.fn(),
  fetchSessionMentions: vi.fn(),
}));
vi.mock("@/app/lib/data/visibility/getVisibilityScope", () => ({
  default: getVisibilityScope,
}));
vi.mock("./fetchSessionMentions", () => ({ default: fetchSessionMentions }));

import fetchPlaceSessionMentions from "./fetchPlaceSessionMentions";

const mention = {
  noteId: 9,
  campaignId: 3,
  campaignTitle: "La caduta di Kang",
  playedOn: "2026-11-28",
  title: "Sessione 3",
};
const player = {
  kind: "campaign",
  campaignId: 3,
  zones: new Set([2]),
  pois: new Set(),
};

describe("fetchPlaceSessionMentions (SPEC-039 T4)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchSessionMentions.mockResolvedValue({ "places:2": [mention] });
  });

  it("reads the place's entries for the DM", async () => {
    getVisibilityScope.mockResolvedValue({ kind: "all" });

    expect(await fetchPlaceSessionMentions(2, "dnd5e")).toEqual({
      mentions: [mention],
      reader: "dm",
    });
    expect(fetchSessionMentions).toHaveBeenCalledWith(
      [{ domain: "places", id: 2 }],
      "dnd5e",
      { kind: "all" }
    );
  });

  it("reads a visible place's entries for a player, in their scope", async () => {
    getVisibilityScope.mockResolvedValue(player);

    expect(await fetchPlaceSessionMentions(2, "dnd5e")).toEqual({
      mentions: [mention],
      reader: "player",
    });
    expect(fetchSessionMentions).toHaveBeenCalledWith(
      expect.anything(),
      "dnd5e",
      player
    );
  });

  it("answers a hidden place like one with no entries", async () => {
    getVisibilityScope.mockResolvedValue(player);

    expect(await fetchPlaceSessionMentions(7, "dnd5e")).toEqual({
      mentions: [],
      reader: "player",
    });
    expect(fetchSessionMentions).not.toHaveBeenCalled();
  });

  it.each([
    [0, "dnd5e"],
    [1.5, "dnd5e"],
    [2, "chess"],
  ])("ignores a bad zone id or system (%s, %s)", async (zoneId, system) => {
    getVisibilityScope.mockResolvedValue({ kind: "all" });

    expect(await fetchPlaceSessionMentions(zoneId, system)).toEqual({
      mentions: [],
      reader: "dm",
    });
    expect(fetchSessionMentions).not.toHaveBeenCalled();
  });

  it("refuses a request without a session", async () => {
    getVisibilityScope.mockRejectedValue(new Error("unauthorized"));

    await expect(fetchPlaceSessionMentions(2, "dnd5e")).rejects.toThrow();
  });
});
