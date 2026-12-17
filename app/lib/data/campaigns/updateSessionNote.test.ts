import { beforeEach, describe, expect, it, vi } from "vitest";

import { auth } from "@/auth";
import { ForbiddenError } from "@/app/lib/auth/requireDm";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { adventure, sessionNote } = vi.hoisted(() => ({
  adventure: { findUnique: vi.fn() },
  sessionNote: { findUnique: vi.fn(), update: vi.fn() },
}));
vi.mock("@/app/lib/connections/prisma", () => ({
  default: { adventure, sessionNote },
}));

import updateSessionNote, { UpdateSessionNoteInput } from "./updateSessionNote";

const input: UpdateSessionNoteInput = {
  id: 5,
  playedOn: "2026-12-12",
  title: "Sessione 4",
  worldDay: null,
  adventureId: null,
  body: '<p>At <a data-record-domain="places" data-record-id="2">the docks</a></p>',
  visibleToPlayers: false,
};

describe("updateSessionNote (SPEC-039 T3)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({
      user: { id: "dm", role: "dm" },
    } as never);
    sessionNote.findUnique.mockResolvedValue({ campaignId: 3 });
    adventure.findUnique.mockResolvedValue({ campaignId: 3 });
  });

  it("refuses a player, without writing", async () => {
    vi.mocked(auth).mockResolvedValue({
      user: { id: "p", role: "player" },
    } as never);
    await expect(updateSessionNote(input)).rejects.toBeInstanceOf(
      ForbiddenError
    );
    expect(sessionNote.update).not.toHaveBeenCalled();
  });

  it("rewrites the mentions from the new body in the same write", async () => {
    const result = await updateSessionNote(input);

    expect(result).toEqual({ ok: true });
    expect(sessionNote.update).toHaveBeenCalledWith({
      where: { id: 5 },
      data: {
        playedOn: new Date("2026-12-12T00:00:00.000Z"),
        title: "Sessione 4",
        worldDay: null,
        adventureId: null,
        body: input.body,
        visibleToPlayers: false,
        mentions: {
          deleteMany: {},
          create: [{ domain: "places", recordId: 2 }],
        },
      },
    });
  });

  it("drops every mention when the links are gone from the body", async () => {
    await updateSessionNote({ ...input, body: "<p>No links now</p>" });

    const [[call]] = sessionNote.update.mock.calls as [
      [{ data: Record<string, unknown> }],
    ];
    expect(call.data.mentions).toEqual({ deleteMany: {}, create: [] });
  });

  it("refuses a note that does not exist", async () => {
    sessionNote.findUnique.mockResolvedValue(null);

    const result = await updateSessionNote(input);

    expect(result).toEqual({
      ok: false,
      errors: { id: [{ key: "sessionNoteNotFound" }] },
    });
    expect(sessionNote.update).not.toHaveBeenCalled();
  });

  it("refuses an adventure of another campaign", async () => {
    adventure.findUnique.mockResolvedValue({ campaignId: 8 });

    const result = await updateSessionNote({ ...input, adventureId: 11 });

    expect(result.ok).toBe(false);
    expect(sessionNote.update).not.toHaveBeenCalled();
  });

  it("refuses invalid input with field errors", async () => {
    const result = await updateSessionNote({ ...input, title: "" });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors).toHaveProperty("title");
    expect(sessionNote.findUnique).not.toHaveBeenCalled();
  });
});
