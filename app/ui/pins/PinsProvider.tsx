"use client";

import { ReactNode, useCallback, useMemo } from "react";

import { pinKey } from "@/app/lib/config/pins/pinnableDomains";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import PinsContext, { type RenderPinToggle } from "./PinsContext";
import PinToggle from "./PinToggle";

/**
 * Hands the pins a list page read server-side to the rows below it, which
 * sit in client components (the libraries), hence a context rather than a
 * prop through every card — as `SessionMentionsProvider` does. Each
 * `LibraryRow` given a `pin` asks it for its `PinToggle`.
 */
export default function PinsProvider({
  system,
  keys,
  full,
  children,
}: {
  system: GameSystem;
  /** `pinKey(domain, id)` of every record pinned in this system's list. */
  keys: readonly string[];
  /** The list is at the cap: unpinned rows cannot be pinned (§5.4). */
  full: boolean;
  children: ReactNode;
}) {
  const pinned = useMemo(() => new Set(keys), [keys]);
  const render = useCallback<RenderPinToggle>(
    (domain, id, name) => (
      <PinToggle
        system={system}
        domain={domain}
        recordId={id}
        name={name}
        pinned={pinned.has(pinKey(domain, id))}
        full={full}
      />
    ),
    [system, pinned, full]
  );
  return <PinsContext.Provider value={render}>{children}</PinsContext.Provider>;
}
