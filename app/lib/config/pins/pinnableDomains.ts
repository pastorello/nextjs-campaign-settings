import isPageInSystem from "@/app/lib/config/isPageInSystem";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import type PinnableDomain from "@/app/lib/definitions/types/PinnableDomain";

/** At most this many pins per DM account per game system (SPEC-040 §5.4). */
export const PIN_CAP = 30;

/**
 * Whether a domain may be pinned in a system's list: the page must exist
 * under that system (ADR-0013 rule 4). NPCs, deities and factions are shared
 * by every system; spells and magic items are 5e's; the Daggerheart
 * catalogues and stat blocks are Daggerheart's.
 */
export function isPinnableIn(
  domain: PinnableDomain,
  system: GameSystem
): boolean {
  return isPageInSystem(domain, system);
}

/** The key a pinned record is known by in `fetchPinnedKeys`' list. */
export function pinKey(domain: PinnableDomain, recordId: number): string {
  return `${domain}:${recordId}`;
}
