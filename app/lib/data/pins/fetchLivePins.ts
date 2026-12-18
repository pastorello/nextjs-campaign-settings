import "server-only";

import prisma from "@/app/lib/connections/prisma";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import PinnableDomain, {
  isPinnableDomain,
} from "@/app/lib/definitions/types/PinnableDomain";
import { pinKey } from "@/app/lib/config/pins/pinnableDomains";
import readPinnedRecords from "./readPinnedRecords";

/** A pin whose record still exists, with the record's current name. */
export interface LivePin {
  id: string;
  domain: PinnableDomain;
  recordId: number;
  position: number;
  name: string;
}

/**
 * One account's pins in one system, in the DM's order, keeping only those
 * whose record still exists (SPEC-040 §5.3): a pin a missed delete path
 * left behind is skipped, never shown as an empty row, and never counted
 * against the cap. One query for the pins, then at most one per pinned
 * domain. Not a Server Action: the caller has already checked the session.
 */
export default async function fetchLivePins(
  userId: string,
  system: GameSystem
): Promise<LivePin[]> {
  try {
    const pins = await prisma.pin.findMany({
      where: { userId, system },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      select: { id: true, domain: true, recordId: true, position: true },
    });

    const idsByDomain = new Map<PinnableDomain, number[]>();
    for (const pin of pins) {
      if (!isPinnableDomain(pin.domain)) continue;
      const ids = idsByDomain.get(pin.domain) ?? [];
      ids.push(pin.recordId);
      idsByDomain.set(pin.domain, ids);
    }

    const names = new Map<string, string>();
    await Promise.all(
      [...idsByDomain].map(async ([domain, ids]) => {
        for (const record of await readPinnedRecords(domain, ids)) {
          names.set(pinKey(domain, record.id), record.name);
        }
      })
    );

    return pins.flatMap((pin) => {
      const name = isPinnableDomain(pin.domain)
        ? names.get(pinKey(pin.domain, pin.recordId))
        : undefined;
      return name === undefined || !isPinnableDomain(pin.domain)
        ? []
        : [{ ...pin, domain: pin.domain, name }];
    });
  } catch (error) {
    throw toDatabaseError("reading quick-reference pins", error);
  }
}
