import isPageInSystem from "@/app/lib/config/isPageInSystem";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import PageType from "@/app/lib/definitions/types/PageType";
import type PinnedEntry from "@/app/lib/definitions/types/PinnedEntry";
import { toDerivedPlacements } from "@/app/modules/maps/lib/utils/deriveEntityAncestry";

import fetchDerivedAncestry from "../maps/fetchDerivedAncestry";
import fetchFieldOptions from "../options/fetchFieldOptions";
import fetchFactionRosters from "../faction/fetchFactionRosters";
import fetchFactionCommunities from "../dhCommunities/fetchFactionCommunities";
import { fetchFilteredSpells } from "../spells/fetchFilteredSpells";
import { fetchFilteredMagicItems } from "../magicitems/fetchFilteredMagicItems";
import { fetchFilteredNpc } from "../npc/fetchFilteredNpc";
import { fetchFilteredDeities } from "../deities/fetchFilteredDeities";
import { fetchFilteredFactions } from "../faction/fetchFilteredFactions";
import { fetchFilteredDhDomainCards } from "../dhDomainCards/fetchFilteredDhDomainCards";
import { fetchFilteredDhWeapons } from "../dhWeapons/fetchFilteredDhWeapons";
import { fetchFilteredDhArmor } from "../dhArmor/fetchFilteredDhArmor";
import { fetchFilteredDhLoot } from "../dhLoot/fetchFilteredDhLoot";
import { fetchFilteredDhAdversaries } from "../dhAdversaries/fetchFilteredDhAdversaries";
import { fetchFilteredDhEnvironments } from "../dhEnvironments/fetchFilteredDhEnvironments";
import type { RawSearchParams } from "../validateParams";
import fetchPins from "./fetchPins";

/** The one record `id` names, read through its list's own reader. */
async function one<T>(
  read: (params: RawSearchParams) => Promise<T[]>,
  id: number
): Promise<T | undefined> {
  // `getQuery` filters any domain on `id` (SPEC-033 T1's single-record
  // export), so this is the list page's read, cut to one row.
  return (await read({ id: String(id) }))[0];
}

/**
 * The signed-in DM's quick-reference panel for one system (SPEC-040 §5.3):
 * the pins in the DM's order, each with its record read through the same
 * reader its list page uses — so a row shows exactly what the list shows —
 * and with what that domain's row needs beside it there (an NPC's or a
 * deity's place, the factions an NPC may name, a faction's roster and
 * communities). Those extras are read once per domain, and only for a
 * domain that has a pin. A pin whose record is gone is skipped.
 *
 * DM-only: `fetchPins` refuses a player's session (§5.5).
 */
export default async function fetchPinnedEntries(
  system: GameSystem
): Promise<PinnedEntry[]> {
  const pins = await fetchPins(system);
  const pinned = new Set(pins.map((pin) => pin.domain));

  const [npcPlaces, factionOptions, deityPlaces, rosters, communities] =
    await Promise.all([
      pinned.has(PageType.Npc)
        ? fetchDerivedAncestry("npc").then(toDerivedPlacements)
        : undefined,
      pinned.has(PageType.Npc) ? fetchFieldOptions("faction") : undefined,
      pinned.has(PageType.Deity)
        ? fetchDerivedAncestry("deity").then(toDerivedPlacements)
        : undefined,
      pinned.has(PageType.Faction) ? fetchFactionRosters() : undefined,
      pinned.has(PageType.Faction) &&
      isPageInSystem(PageType.DhCommunity, system)
        ? fetchFactionCommunities()
        : undefined,
    ]);

  const entries = await Promise.all(
    pins.map(
      async ({
        id: pinId,
        domain,
        recordId,
      }): Promise<PinnedEntry | undefined> => {
        switch (domain) {
          case PageType.Spell: {
            const item = await one(fetchFilteredSpells, recordId);
            return item && { pinId, domain, item };
          }
          case PageType.MagicItem: {
            const item = await one(fetchFilteredMagicItems, recordId);
            return item && { pinId, domain, item };
          }
          case PageType.Npc: {
            const item = await one(fetchFilteredNpc, recordId);
            return (
              item && {
                pinId,
                domain,
                item,
                placement: npcPlaces?.[item.id],
                optionBundle: { faction: factionOptions ?? [] },
              }
            );
          }
          case PageType.Deity: {
            const item = await one(fetchFilteredDeities, recordId);
            return (
              item && { pinId, domain, item, placement: deityPlaces?.[item.id] }
            );
          }
          case PageType.Faction: {
            const item = await one(fetchFilteredFactions, recordId);
            return (
              item && {
                pinId,
                domain,
                item,
                roster: rosters?.get(item.id) ?? [],
                ...(communities && {
                  communities: communities.get(item.id) ?? [],
                }),
              }
            );
          }
          case PageType.DhDomainCard: {
            const item = await one(fetchFilteredDhDomainCards, recordId);
            return item && { pinId, domain, item };
          }
          case PageType.DhWeapon: {
            const item = await one(fetchFilteredDhWeapons, recordId);
            return item && { pinId, domain, item };
          }
          case PageType.DhArmor: {
            const item = await one(fetchFilteredDhArmor, recordId);
            return item && { pinId, domain, item };
          }
          case PageType.DhLoot: {
            const item = await one(fetchFilteredDhLoot, recordId);
            return item && { pinId, domain, item };
          }
          case PageType.DhAdversary: {
            const item = await one(fetchFilteredDhAdversaries, recordId);
            return item && { pinId, domain, item };
          }
          case PageType.DhEnvironment: {
            const item = await one(fetchFilteredDhEnvironments, recordId);
            return item && { pinId, domain, item };
          }
        }
      }
    )
  );

  return entries.filter((entry): entry is PinnedEntry => entry !== undefined);
}
