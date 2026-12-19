import { ReactNode } from "react";

import getViewer from "@/app/lib/auth/getViewer";
import { isPinnableIn } from "@/app/lib/config/pins/pinnableDomains";
import fetchPinnedKeys from "@/app/lib/data/pins/fetchPinnedKeys";
import { isGameSystem } from "@/app/lib/definitions/GameSystem";
import { isPinnableDomain } from "@/app/lib/definitions/types/PinnableDomain";
import PinsProvider from "./PinsProvider";

/**
 * The server half of the list pages' pin toggles (SPEC-040 T3): for a DM
 * on a domain pinnable in this system, reads which records are pinned and
 * whether the list is full, and mounts `PinsProvider` around `children`.
 * For a player, or a domain that cannot be pinned here, it reads nothing and
 * mounts nothing, so no row draws a toggle (§5.5).
 *
 * Without a `domain` — the search page, whose results span every domain
 * (T5) — it mounts for a DM whatever the domain, and the rows decide which
 * of them may draw a toggle (`PIN_DOMAIN_OF_SEARCH`).
 */
export default async function ResolvedPins({
  domain,
  system,
  children,
}: {
  domain?: string | undefined;
  system: string;
  children: ReactNode;
}) {
  if (
    !isGameSystem(system) ||
    (domain !== undefined &&
      (!isPinnableDomain(domain) || !isPinnableIn(domain, system)))
  ) {
    return children;
  }
  const viewer = await getViewer();
  if (viewer?.kind !== "dm") return children;

  const { keys, full } = await fetchPinnedKeys(system);
  return (
    <PinsProvider system={system} keys={keys} isFull={full}>
      {children}
    </PinsProvider>
  );
}
