import { vi } from "vitest";

/**
 * The Prisma surface the pin data functions touch, as hoistable mocks. Each
 * pinnable table only needs `findMany` (`readPinnedRecords`).
 */
export function pinPrismaMocks() {
  const record = () => ({ findMany: vi.fn().mockResolvedValue([]) });
  return {
    pin: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      aggregate: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
    },
    spells: record(),
    magicitems: record(),
    npc: record(),
    deities: record(),
    faction: record(),
    dhDomainCard: record(),
    dhWeapon: record(),
    dhArmor: record(),
    dhLoot: record(),
    dhAdversary: record(),
    dhEnvironment: record(),
    $transaction: vi.fn(),
  };
}

/**
 * The one instance every pin test's `vi.mock` of the Prisma connection
 * returns, imported by the test too, so the test reaches plain `vi.fn()`s.
 */
export const pinDb = pinPrismaMocks();

export const DM_ID = "00000000-0000-4000-8000-000000000001";

export const dmSession = {
  user: { id: DM_ID, name: "dm", role: "dm" },
} as never;
export const playerSession = {
  user: { id: DM_ID, name: "p", role: "player" },
} as never;
