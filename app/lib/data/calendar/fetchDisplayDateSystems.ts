import "server-only";

import { resolveDisplayDateSystem } from "@/app/lib/calendar/resolveDisplayDateSystem";
import fetchDateSystems from "./fetchDateSystems";
import readDisplayDateSystemId from "./readDisplayDateSystemId";

/**
 * Every date system, and the one the viewer reads dates in: their choice
 * (the toggle's cookie), else the world default. The migration seeds the
 * universal count, so there is always a system to fall back on.
 */
export default async function fetchDisplayDateSystems() {
  const [systems, preferredId] = await Promise.all([
    fetchDateSystems(),
    readDisplayDateSystemId(),
  ]);
  const displaySystem = resolveDisplayDateSystem(systems, preferredId);
  if (displaySystem === undefined) {
    throw new Error("No date system exists; the universal count is missing.");
  }
  return { systems, displaySystem };
}
