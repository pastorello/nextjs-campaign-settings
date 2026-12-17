import { beforeEach, describe, expect, it, vi } from "vitest";

import { PINNABLE_DOMAINS } from "@/app/lib/definitions/types/PinnableDomain";
import type PinnableDomain from "@/app/lib/definitions/types/PinnableDomain";
import PageType from "@/app/lib/definitions/types/PageType";
import DatabaseError from "@/app/lib/errors/DatabaseError";

/**
 * SPEC-040 T2: every pinnable domain's delete removes the record's pins in
 * the same transaction as the record. The mocks return inert operation
 * descriptors and only `$transaction` "runs" them, so a test can see which
 * operations were committed together — and that a failed transaction is
 * the only place the pin delete was ever handed to.
 */
const db = vi.hoisted(() => {
  const table = (name: string) => ({
    findUnique: vi.fn(),
    delete: vi.fn((args: unknown) => ({ op: "delete", table: name, args })),
  });
  return {
    spells: table("spells"),
    magicitems: table("magicitems"),
    npc: { ...table("npc"), findMany: vi.fn() },
    deities: table("deities"),
    faction: table("faction"),
    dhDomainCard: table("dhDomainCard"),
    dhWeapon: table("dhWeapon"),
    dhArmor: table("dhArmor"),
    dhLoot: table("dhLoot"),
    dhAdversary: table("dhAdversary"),
    dhEnvironment: table("dhEnvironment"),
    dhEnvironmentAdversary: { count: vi.fn() },
    pin: {
      deleteMany: vi.fn((args: unknown) => ({ op: "deletePins", args })),
    },
    $transaction: vi.fn(),
    deleteRecordImage: vi.fn(),
  };
});
vi.mock("@/app/lib/connections/prisma", () => ({ default: db }));
vi.mock("@/app/lib/data/recordImages/deleteRecordImage", () => ({
  default: db.deleteRecordImage,
}));

import { deleteSpellById } from "@/app/lib/data/spells/deleteSpellById";
import { deleteMagicItemById } from "@/app/lib/data/magicitems/deleteMagicItemById";
import { deleteNpcById } from "@/app/lib/data/npc/deleteNpcById";
import { deleteDeityById } from "@/app/lib/data/deities/deleteDeityById";
import { deleteFactionById } from "@/app/lib/data/faction/deleteFactionById";
import { deleteDhDomainCardById } from "@/app/lib/data/dhDomainCards/deleteDhDomainCardById";
import { deleteDhWeaponById } from "@/app/lib/data/dhWeapons/deleteDhWeaponById";
import { deleteDhArmorById } from "@/app/lib/data/dhArmor/deleteDhArmorById";
import { deleteDhLootById } from "@/app/lib/data/dhLoot/deleteDhLootById";
import { deleteDhAdversaryById } from "@/app/lib/data/dhAdversaries/deleteDhAdversaryById";
import { deleteDhEnvironmentById } from "@/app/lib/data/dhEnvironments/deleteDhEnvironmentById";

type Table = Exclude<
  keyof typeof db,
  "pin" | "$transaction" | "deleteRecordImage" | "dhEnvironmentAdversary"
>;

/** Each pinnable domain's table and delete. A `Record` over the closed
 * list, so a twelfth pinnable domain fails to compile until it is here. */
const deletes: Record<
  PinnableDomain,
  { table: Table; remove: (id: number) => Promise<void> }
> = {
  [PageType.Spell]: { table: "spells", remove: deleteSpellById },
  [PageType.MagicItem]: { table: "magicitems", remove: deleteMagicItemById },
  [PageType.Npc]: { table: "npc", remove: deleteNpcById },
  [PageType.Deity]: { table: "deities", remove: deleteDeityById },
  [PageType.Faction]: { table: "faction", remove: deleteFactionById },
  [PageType.DhDomainCard]: {
    table: "dhDomainCard",
    remove: deleteDhDomainCardById,
  },
  [PageType.DhWeapon]: { table: "dhWeapon", remove: deleteDhWeaponById },
  [PageType.DhArmor]: { table: "dhArmor", remove: deleteDhArmorById },
  [PageType.DhLoot]: { table: "dhLoot", remove: deleteDhLootById },
  [PageType.DhAdversary]: {
    table: "dhAdversary",
    remove: deleteDhAdversaryById,
  },
  [PageType.DhEnvironment]: {
    table: "dhEnvironment",
    remove: deleteDhEnvironmentById,
  },
};

describe("deleting a pinnable record removes its pins (SPEC-040 T2)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    for (const { table } of Object.values(deletes))
      db[table].findUnique.mockResolvedValue({
        id: 7,
        name: "Invented",
        imageId: 3,
      });
    db.npc.findMany.mockResolvedValue([]);
    db.dhEnvironmentAdversary.count.mockResolvedValue(0);
  });

  it("covers every pinnable domain", () => {
    expect(Object.keys(deletes).sort()).toEqual([...PINNABLE_DOMAINS].sort());
  });

  it.each(PINNABLE_DOMAINS)(
    "%s: deletes the record and its pins in one transaction",
    async (domain) => {
      const { table, remove } = deletes[domain];
      db.$transaction.mockImplementation((ops: unknown[]) =>
        Promise.resolve(ops)
      );

      await remove(7);

      expect(db.$transaction).toHaveBeenCalledTimes(1);
      expect(db.$transaction).toHaveBeenCalledWith([
        { op: "delete", table, args: { where: { id: 7 } } },
        { op: "deletePins", args: { where: { domain, recordId: 7 } } },
      ]);
    }
  );

  it.each(PINNABLE_DOMAINS)(
    "%s: a failed delete commits nothing, so the pin stays",
    async (domain) => {
      const { remove } = deletes[domain];
      db.$transaction.mockRejectedValue(new Error("connection lost"));

      await expect(remove(7)).rejects.toBeInstanceOf(DatabaseError);

      // The pin delete was only ever part of the rolled-back transaction.
      expect(db.pin.deleteMany).toHaveBeenCalledTimes(1);
      expect(db.$transaction).toHaveBeenCalledTimes(1);
      expect(db.deleteRecordImage).not.toHaveBeenCalled();
    }
  );
});
