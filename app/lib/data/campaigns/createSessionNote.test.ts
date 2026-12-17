import { beforeEach, describe, expect, it, vi } from "vitest";

import { auth } from "@/auth";
import { ForbiddenError, UnauthorizedError } from "@/app/lib/auth/requireDm";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { campaign, adventure, sessionNote } = vi.hoisted(() => ({
  campaign: { findUnique: vi.fn() },
  adventure: { findUnique: vi.fn() },
  sessionNote: { create: vi.fn() },
}));
vi.mock("@/app/lib/connections/prisma", () => ({
  default: { campaign, adventure, sessionNote },
}));

import createSessionNote, { CreateSessionNoteInput } from "./createSessionNote";

const input: CreateSessionNoteInput = {
  campaignId: 3,
  playedOn: "2026-12-12",
  title: "Sessione 4",
  worldDay: 1200,
  adventureId: 7,
  body: '<p onclick="x()">Met <a data-record-domain="npc" data-record-id="42">Mira</a>, then <a data-record-domain="npc" data-record-id="42">her</a> again<script>1</script></p>',
  visibleToPlayers: true,
};

describe("createSessionNote (SPEC-039 T3)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({
      user: { id: "dm", role: "dm" },
    } as never);
    campaign.findUnique.mockResolvedValue({ id: 3 });
    adventure.findUnique.mockResolvedValue({ campaignId: 3 });
    sessionNote.create.mockResolvedValue({ id: 1 });
  });

  it("refuses a player and a missing session, without writing", async () => {
    vi.mocked(auth).mockResolvedValue({
      user: { id: "p", role: "player" },
    } as never);
    await expect(createSessionNote(input)).rejects.toBeInstanceOf(
      ForbiddenError
    );
    vi.mocked(auth).mockResolvedValue(null as never);
    await expect(createSessionNote(input)).rejects.toBeInstanceOf(
      UnauthorizedError
    );
    expect(sessionNote.create).not.toHaveBeenCalled();
  });

  it("writes the sanitised note with one mention per linked record", async () => {
    const result = await createSessionNote(input);

    expect(result).toEqual({ ok: true });
    expect(sessionNote.create).toHaveBeenCalledWith({
      data: {
        campaignId: 3,
        playedOn: new Date("2026-12-12T00:00:00.000Z"),
        title: "Sessione 4",
        worldDay: 1200,
        adventureId: 7,
        body: '<p>Met <a data-record-domain="npc" data-record-id="42">Mira</a>, then <a data-record-domain="npc" data-record-id="42">her</a> again</p>',
        visibleToPlayers: true,
        mentions: { create: [{ domain: "npc", recordId: 42 }] },
      },
    });
  });

  it("stores an empty body as none, with no mentions", async () => {
    await createSessionNote({
      ...input,
      body: "",
      adventureId: null,
      worldDay: null,
      visibleToPlayers: false,
    });

    expect(adventure.findUnique).not.toHaveBeenCalled();
    const [[call]] = sessionNote.create.mock.calls as [
      [{ data: Record<string, unknown> }],
    ];
    expect(call.data).toMatchObject({
      body: null,
      adventureId: null,
      worldDay: null,
      visibleToPlayers: false,
      mentions: { create: [] },
    });
  });

  it.each([
    ["title", { title: "  " }],
    ["playedOn", { playedOn: "2026-02-30" }],
    ["playedOn", { playedOn: "" }],
    ["worldDay", { worldDay: -1 }],
    ["visibleToPlayers", { visibleToPlayers: undefined }],
  ])(
    "refuses a bad %s with a field error, without writing",
    async (field, change) => {
      const result = await createSessionNote({ ...input, ...change } as never);

      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors).toHaveProperty(field);
      expect(sessionNote.create).not.toHaveBeenCalled();
    }
  );

  it("refuses a campaign that does not exist", async () => {
    campaign.findUnique.mockResolvedValue(null);

    const result = await createSessionNote(input);

    expect(result).toEqual({
      ok: false,
      errors: { campaignId: [{ key: "campaignNotFound" }] },
    });
    expect(sessionNote.create).not.toHaveBeenCalled();
  });

  it("refuses another campaign's adventure", async () => {
    adventure.findUnique.mockResolvedValue({ campaignId: 9 });

    const result = await createSessionNote(input);

    expect(result).toEqual({
      ok: false,
      errors: { adventureId: [{ key: "adventureNotInCampaign" }] },
    });
    expect(sessionNote.create).not.toHaveBeenCalled();
  });
});
