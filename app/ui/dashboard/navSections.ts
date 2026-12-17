import { PLAYER_PAGES } from "@/app/lib/auth/playerPages";
import isPageInSystem from "@/app/lib/config/isPageInSystem";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import PageType from "@/app/lib/definitions/types/PageType";
import { dashboardPath } from "@/i18n/dashboardPath";

type DashboardSubpath = Parameters<typeof dashboardPath>[1];

/** A header section (SPEC-037 §5.1), keyed into `common.nav.sections`. */
export type NavSectionKey =
  "campaign" | "world" | "compendium" | "encounters" | "manage";

/** One entry of a section's second row, keyed into `common.nav`. */
export interface NavItem {
  key: string;
  /** Paths inside the system segment; `dashboardPath` adds the rest. */
  href: DashboardSubpath;
  /** The section's admin list: "Modifica" on `href`, "Fine modifica" here. */
  admin?: DashboardSubpath;
  /**
   * The `pagesConfig` page behind a catalogue entry. The entry is shown only
   * under the page's system (ADR-0013 rule 4); without one it is the world,
   * shared by every system.
   */
  page?: PageType;
  /** Other pages that belong to this entry (a campaign's own pages). */
  also?: DashboardSubpath[];
  /**
   * Offered to a player only: the DM has the same thing elsewhere (the
   * player's "Diario" is the campaign's "Note" tab, SPEC-039 §5.4).
   */
  playerOnly?: boolean;
}

export interface NavSection {
  key: NavSectionKey;
  items: NavItem[];
}

/**
 * The header's sections and their items, decided with the DM on 2026-12-11
 * (SPEC-037 §5.1). Every page the sidebar linked to is here; the order is
 * the header's.
 */
export const NAV_SECTIONS: readonly NavSection[] = [
  {
    key: "campaign",
    items: [
      { key: "home", href: "" },
      { key: "campaign", href: "/campaign", also: ["/adventure"] },
      // SPEC-039 T3b: the diary of the campaign the player is viewing.
      { key: "diary", href: "/diary", playerOnly: true },
    ],
  },
  {
    key: "world",
    items: [
      { key: "geography", href: "/geography", also: ["/world"] },
      { key: "history", href: "/world/history" },
      { key: "worldCalendar", href: "/world/calendar" },
      { key: "deities", href: "/deities", admin: "/admin/deities" },
      { key: "factions", href: "/factions", admin: "/admin/factions" },
      { key: "npc", href: "/npc", admin: "/admin/npc" },
    ],
  },
  {
    key: "compendium",
    items: [
      {
        key: "spells",
        page: PageType.Spell,
        href: "/spells",
        admin: "/admin/spells",
      },
      {
        key: "magicItems",
        page: PageType.MagicItem,
        href: "/magicitems",
        admin: "/admin/magicitems",
      },
      {
        key: "treasure",
        page: PageType.Treasure,
        href: "/treasures",
        admin: "/admin/treasures",
      },
      // SPEC-021, SPEC-027: the Daggerheart catalogues.
      {
        key: "dhClasses",
        page: PageType.DhClass,
        href: "/classes",
        admin: "/admin/classes",
      },
      // No public list: a subclass is shown on its class's page (SPEC-021
      // T6), so the entry is the admin list.
      {
        key: "dhSubclasses",
        page: PageType.DhSubclass,
        href: "/admin/subclasses",
        also: ["/subclasses"],
      },
      {
        key: "dhDomains",
        page: PageType.DhDomain,
        href: "/domains",
        admin: "/admin/domains",
      },
      {
        key: "dhDomainCards",
        page: PageType.DhDomainCard,
        href: "/domain-cards",
        admin: "/admin/domain-cards",
      },
      {
        key: "dhAncestries",
        page: PageType.DhAncestry,
        href: "/ancestries",
        admin: "/admin/ancestries",
      },
      {
        key: "dhCommunities",
        page: PageType.DhCommunity,
        href: "/communities",
        admin: "/admin/communities",
      },
    ],
  },
  {
    // SPEC-028, SPEC-029: Daggerheart's stat blocks and equipment, so the
    // section exists under `daggerheart` alone.
    key: "encounters",
    items: [
      {
        key: "dhAdversaries",
        page: PageType.DhAdversary,
        href: "/adversaries",
        admin: "/admin/adversaries",
      },
      {
        key: "dhEnvironments",
        page: PageType.DhEnvironment,
        href: "/environments",
        admin: "/admin/environments",
      },
      {
        key: "dhWeapons",
        page: PageType.DhWeapon,
        href: "/weapons",
        admin: "/admin/weapons",
      },
      {
        key: "dhArmor",
        page: PageType.DhArmor,
        href: "/armor",
        admin: "/admin/armor",
      },
      {
        key: "dhLoot",
        page: PageType.DhLoot,
        href: "/loot",
        admin: "/admin/loot",
      },
    ],
  },
  {
    // SPEC-022 T3: every account. Not a player page, so a player never sees
    // the section.
    key: "manage",
    items: [{ key: "accounts", href: "/admin/accounts" }],
  },
];

/**
 * The account menu's links (SPEC-037 §5.1), beside the language switch and
 * sign-out. Filtered like the sections: the own-account page is not one a
 * player may open.
 */
export const ACCOUNT_MENU_ITEMS: readonly NavItem[] = [
  { key: "myAccount", href: "/account" },
  // The attribution the SRD 5.2.1's licence asks for (licensing.md §3).
  { key: "credits", href: "/credits" },
];

/**
 * Whether an item is offered: its catalogue exists under `system`, and a
 * player (SPEC-022 T7) gets only the pages open to them, everything else
 * being refused by the server anyway; a DM, none of the player-only ones.
 */
export function isNavItemShown(
  item: NavItem,
  system: GameSystem,
  player: boolean
): boolean {
  return (
    (item.page === undefined || isPageInSystem(item.page, system)) &&
    (player ? PLAYER_PAGES.includes(item.href) : !item.playerOnly)
  );
}

/** The sections offered under `system`, each without the items it hides. */
export function navSectionsFor(
  system: GameSystem,
  player: boolean
): NavSection[] {
  return NAV_SECTIONS.flatMap((section) => {
    const items = section.items.filter((item) =>
      isNavItemShown(item, system, player)
    );
    return items.length > 0 ? [{ ...section, items }] : [];
  });
}

function itemPaths(item: NavItem): DashboardSubpath[] {
  return [item.href, ...(item.admin ? [item.admin] : []), ...(item.also ?? [])];
}

// `/npc` covers `/npc` and `/npc/…`; the overview's empty path only itself.
function matchLength(
  system: GameSystem,
  pathname: string,
  path: DashboardSubpath
): number {
  const full = dashboardPath(system, path);
  if (pathname === full) return full.length;
  if (path !== "" && pathname.startsWith(`${full}/`)) return full.length;
  return -1;
}

export interface NavLocation {
  section: NavSectionKey;
  item: NavItem;
}

/**
 * The section and item a URL is in, by the longest matching path: an admin
 * list's "new" page is its item's (`/admin/npc/new` is Mondo → Personaggi),
 * `/world/history` is Storia, not Geografia. `null` on a page no item names
 * (search, the own account, credits).
 */
export function currentNavLocation(
  sections: readonly NavSection[],
  system: GameSystem,
  pathname: string
): NavLocation | null {
  let best: (NavLocation & { length: number }) | null = null;
  for (const section of sections) {
    for (const item of section.items) {
      for (const path of itemPaths(item)) {
        const length = matchLength(system, pathname, path);
        if (length > (best?.length ?? -1)) {
          best = { section: section.key, item, length };
        }
      }
    }
  }
  return best && { section: best.section, item: best.item };
}

/**
 * Where the page header's edit toggle leads (SPEC-037 §5.2): from a public
 * list to its admin list ("Modifica"), and back ("Fine modifica"). `null`
 * on any other page, including an admin list's "new" form.
 */
export function editToggleFor(
  system: GameSystem,
  pathname: string
): { mode: "edit" | "done"; href: string } | null {
  for (const section of NAV_SECTIONS) {
    for (const item of section.items) {
      if (!item.admin) continue;
      if (pathname === dashboardPath(system, item.href)) {
        return { mode: "edit", href: dashboardPath(system, item.admin) };
      }
      if (pathname === dashboardPath(system, item.admin)) {
        return { mode: "done", href: dashboardPath(system, item.href) };
      }
    }
  }
  return null;
}
