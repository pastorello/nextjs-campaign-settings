import { describe, expect, it, vi } from "vitest";

import PageType from "@/app/lib/definitions/types/PageType";
import deletePinsOf from "./deletePinsOf";

describe("deletePinsOf (SPEC-040 T1)", () => {
  it("deletes every account's pins of the record, in the given transaction", async () => {
    const deleteMany = vi.fn().mockResolvedValue({ count: 2 });
    const tx = { pin: { deleteMany } } as never;

    await deletePinsOf(tx, PageType.Npc, 12);

    expect(deleteMany).toHaveBeenCalledWith({
      where: { domain: "npc", recordId: 12 },
    });
  });
});
