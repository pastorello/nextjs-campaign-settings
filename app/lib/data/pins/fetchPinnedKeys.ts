import requireDm from "@/app/lib/auth/requireDm";
import { isGameSystem } from "@/app/lib/definitions/GameSystem";
import { PIN_CAP, pinKey } from "@/app/lib/config/pins/pinnableDomains";
import fetchLivePins from "./fetchLivePins";

/**
 * What a list page needs to draw its pin toggles (SPEC-040 §5.2): the
 * `pinKey` of every record the signed-in DM has pinned in this system, and
 * whether the list is at the cap, which disables the toggle on unpinned
 * rows. Counts only pins whose record exists, like the cap itself. DM-only.
 */
export default async function fetchPinnedKeys(
  system: string
): Promise<{ keys: string[]; full: boolean }> {
  const session = await requireDm();
  if (!isGameSystem(system)) return { keys: [], full: false };
  const live = await fetchLivePins(session.user.id, system);
  return {
    keys: live.map((pin) => pinKey(pin.domain, pin.recordId)),
    full: live.length >= PIN_CAP,
  };
}
