import PageType from "@/app/lib/definitions/types/PageType";

/**
 * The domains a DM may pin to the quick-reference panel (SPEC-040 §5.1), as
 * `PageType` values — the list pages' own route segments. A closed list: the
 * pin actions' validator refuses anything else, so a client cannot pin a
 * campaign, a scene or a place by sending its name.
 *
 * These strings are **stored data** (`pin.domain`), so renaming one is a
 * data migration. Which system a domain may be pinned in is not restated
 * here: it is the page's own `system` in `pagesConfig` (`isPinnableIn`).
 */
export const PINNABLE_DOMAINS = [
  PageType.Spell,
  PageType.MagicItem,
  PageType.Npc,
  PageType.Deity,
  PageType.Faction,
  PageType.DhDomainCard,
  PageType.DhWeapon,
  PageType.DhArmor,
  PageType.DhLoot,
  PageType.DhAdversary,
  PageType.DhEnvironment,
] as const;

type PinnableDomain = (typeof PINNABLE_DOMAINS)[number];

export function isPinnableDomain(value: unknown): value is PinnableDomain {
  return (PINNABLE_DOMAINS as readonly unknown[]).includes(value);
}

export default PinnableDomain;
