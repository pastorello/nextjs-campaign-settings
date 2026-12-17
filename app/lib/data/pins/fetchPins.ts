import requireDm from "@/app/lib/auth/requireDm";
import { isGameSystem } from "@/app/lib/definitions/GameSystem";
import fetchLivePins, { type LivePin } from "./fetchLivePins";

/**
 * The signed-in DM's quick-reference pins for one system, in the DM's
 * order, each with its record's current name (SPEC-040 §5.3). A pin whose
 * record no longer exists is skipped. DM-only (§5.5): a player's session is
 * refused like any DM-only read. An unknown system has no pins.
 */
export default async function fetchPins(system: string): Promise<LivePin[]> {
  const session = await requireDm();
  if (!isGameSystem(system)) return [];
  return fetchLivePins(session.user.id, system);
}
