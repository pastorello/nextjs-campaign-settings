"use client";

import { Link } from "@/i18n/navigation";
import { dashboardPath } from "@/i18n/dashboardPath";
import useGameSystem from "@/app/lib/hooks/useGameSystem";
import type OptionBundle from "@/app/lib/definitions/types/OptionBundle";

/**
 * An NPC's faction, linking to the factions list filtered on its name, or an
 * em dash for none (SPEC-006 decision 8), not a link to nowhere. Resolved
 * from the bundle directly: the link needs the same name the label shows.
 */
export default function NpcFactionLink({
  factionId,
  optionBundle,
}: {
  factionId: unknown;
  /** Absent renders an em dash. */
  optionBundle?: OptionBundle | undefined;
}) {
  const system = useGameSystem();
  const faction = optionBundle?.faction?.find(
    (option) => option.value === factionId
  );
  if (!faction) return "—";
  return (
    <Link
      href={dashboardPath(
        system,
        `/factions?query=${encodeURIComponent(faction.label)}`
      )}
      className="text-accent hover:underline"
    >
      {faction.label}
    </Link>
  );
}
