import PageType from "@/app/lib/definitions/types/PageType";

/**
 * The order an import creates the domains in (SPEC-033 §5 Import step 4),
 * after places (by depth) and landmarks: every domain after the domains its
 * relation fields point into, so each remapped id already exists when a row
 * names it. `importOrder.test.ts` checks it against `relationFields`.
 */
const IMPORT_ORDER: readonly PageType[] = [
  PageType.Faction,
  PageType.DhDomain,
  PageType.DhClass,
  PageType.DhSubclass,
  PageType.DhDomainCard,
  PageType.DhAdversary,
  PageType.DhEnvironment,
  PageType.DhCommunity,
  PageType.DhAncestry,
  PageType.DhWeapon,
  PageType.DhArmor,
  PageType.DhLoot,
  PageType.Spell,
  PageType.MagicItem,
  PageType.Treasure,
  PageType.Npc,
  PageType.Deity,
];

export default IMPORT_ORDER;

/** Places ordered so that each comes after its parent. */
export function placesByDepth<
  T extends { id: number; parentId: number | null },
>(places: readonly T[]): T[] {
  const byId = new Map(places.map((place) => [place.id, place]));
  const depth = new Map<number, number>();
  const depthOf = (place: T): number => {
    const known = depth.get(place.id);
    if (known !== undefined) return known;
    const parent =
      place.parentId === null ? undefined : byId.get(place.parentId);
    // A cycle never reaches here: `checkArchiveRelations` refused it.
    const value = parent === undefined ? 0 : depthOf(parent) + 1;
    depth.set(place.id, value);
    return value;
  };
  return [...places].sort((a, b) => depthOf(a) - depthOf(b) || a.id - b.id);
}
