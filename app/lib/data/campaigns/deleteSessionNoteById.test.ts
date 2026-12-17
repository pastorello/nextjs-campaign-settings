import { beforeEach, describe, expect, it, vi } from "vitest";

import { auth } from "@/auth";
import { ForbiddenError } from "@/app/lib/auth/requireDm";
import NotFoundError from "@/app/lib/errors/NotFoundError";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { sessionNote } = vi.hoisted(() => ({
  sessionNote: { deleteMany: vi.fn() },
}));
vi.mock("@/app/lib/connections/prisma", () => ({ default: { sessionNote } }));

import deleteSessionNoteById from "./deleteSessionNoteById";

describe("deleteSessionNoteById (SPEC-039 T3)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({
      user: { id: "dm", role: "dm" },
    } as never);
    sessionNote.deleteMany.mockResolvedValue({ count: 1 });
  });

  it("deletes the note", async () => {
    await deleteSessionNoteById(5);
    expect(sessionNote.deleteMany).toHaveBeenCalledWith({ where: { id: 5 } });
  });

  it("refuses a player, without deleting", async () => {
    vi.mocked(auth).mockResolvedValue({
      user: { id: "p", role: "player" },
    } as never);
    await expect(deleteSessionNoteById(5)).rejects.toBeInstanceOf(
      ForbiddenError
    );
    expect(sessionNote.deleteMany).not.toHaveBeenCalled();
  });

  it("says when there was no such note", async () => {
    sessionNote.deleteMany.mockResolvedValue({ count: 0 });
    await expect(deleteSessionNoteById(5)).rejects.toBeInstanceOf(
      NotFoundError
    );
    await expect(deleteSessionNoteById(-2)).rejects.toBeInstanceOf(
      NotFoundError
    );
  });
});
