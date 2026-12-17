import { describe, expect, it, vi } from "vitest";

import DatabaseError from "@/app/lib/errors/DatabaseError";

import dropAliasEqualToStoredName from "./dropAliasEqualToStoredName";

describe("dropAliasEqualToStoredName (SPEC-041 §5.1)", () => {
  it("drops an alias equal to the stored name when the update posts only the aliases", async () => {
    const readName = vi.fn().mockResolvedValue("Palla di fuoco");

    const result = await dropAliasEqualToStoredName(
      { id: 7, searchAliases: "Fireball\npalla di fuoco" },
      "spell",
      readName
    );

    expect(readName).toHaveBeenCalledWith(7);
    expect(result).toEqual({ id: 7, searchAliases: "Fireball" });
  });

  it("stores null when the stored name was the only alias", async () => {
    const result = await dropAliasEqualToStoredName(
      { id: 7, searchAliases: "Aiuto" },
      "spell",
      () => Promise.resolve("Aiuto")
    );

    expect(result).toEqual({ id: 7, searchAliases: null });
  });

  it("does not read the name when the payload carries one, or no aliases", async () => {
    const readName = vi.fn();

    await dropAliasEqualToStoredName(
      { id: 7, name: "Aiuto", searchAliases: "Help" },
      "spell",
      readName
    );
    await dropAliasEqualToStoredName({ id: 7, level: 2 }, "spell", readName);
    await dropAliasEqualToStoredName(
      { id: 7, searchAliases: null },
      "spell",
      readName
    );

    expect(readName).not.toHaveBeenCalled();
  });

  it("wraps a failed read in a DatabaseError", async () => {
    await expect(
      dropAliasEqualToStoredName(
        { id: 7, searchAliases: "Help" },
        "spell",
        () => Promise.reject(new Error("boom"))
      )
    ).rejects.toBeInstanceOf(DatabaseError);
  });
});
