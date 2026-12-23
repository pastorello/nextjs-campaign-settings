import "server-only";

import fieldError from "@/app/lib/data/validation/fieldError";
import toFieldErrors from "@/app/lib/data/validation/toFieldErrors";
import type FieldErrorKey from "@/app/lib/definitions/types/FieldErrorKey";
import type MutationResult from "@/app/lib/definitions/types/MutationResult";
import type AssignLocationInput from "@/app/lib/definitions/interfaces/maps/AssignLocationInput";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";
import { revalidateDashboard } from "@/app/lib/utils/revalidateDashboard";
import { buildAssignLocationSchema } from "../validation/assignLocationSchema";
import resolveLocationAssignment from "./resolveLocationAssignment";

interface Location {
  zoneId: number | null;
  poiId: number | null;
}

/** What `prisma.npc` and `prisma.deities` share here. */
interface LocatedTable {
  update(args: { where: { id: number }; data: Location }): PromiseLike<unknown>;
  updateMany(args: {
    where: { id: number } & Location;
    data: Location;
  }): PromiseLike<{ count: number }>;
  findUnique(args: {
    where: { id: number };
    select: { id: true };
  }): PromiseLike<{ id: number } | null>;
}

interface LocatedEntity {
  table: LocatedTable;
  /** Names the entity in a logged database error. */
  label: string;
  page: "npc" | "deities";
  notFound: FieldErrorKey;
}

/**
 * Assigns or clears a character's or a deity's location (SPEC-008 T3) — the
 * sole writer of their `zoneId`/`poiId` from the assignment dialog. Bespoke,
 * outside `buildEntitySchema`'s generic update path: `location` is
 * deliberately absent from `formFields` (§7), since assignment happens through
 * a dedicated modal, never the record's form.
 *
 * Refuses to attach an entity that already has a location (TD-93) — see the
 * guarded write below.
 *
 * It does not check the session: `assignNpcLocation` and
 * `assignDeityLocation`, the Server Actions that call it, do that first.
 */
export default async function assignEntityLocation(
  { table, label, page, notFound }: LocatedEntity,
  formData: AssignLocationInput
): Promise<MutationResult> {
  const parsed = buildAssignLocationSchema().safeParse(formData);
  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }

  const resolved = await resolveLocationAssignment(
    parsed.data.zoneId,
    parsed.data.poiId
  );
  if (!resolved.ok) {
    return resolved;
  }

  // TD-93's invariant, enforced by the database rather than by a read
  // followed by a write: the pre-state travels inside `updateMany`'s
  // `where`, so Postgres is what refuses a second attachment and no
  // interleaved write can slip between a check and an update. Clearing is
  // exempt — it is the removal the refusal points the DM at, and
  // `deletePlace` reparents an attached entity the same way, which is why
  // this is a guarded write here and not a trigger on the table.
  const attaching = resolved.zoneId !== null || resolved.poiId !== null;

  if (!attaching) {
    try {
      await table.update({
        where: { id: parsed.data.id },
        data: { zoneId: null, poiId: null },
      });
    } catch (error) {
      throw toDatabaseError(`assigning ${label} location`, error);
    }

    revalidateDashboard(page);
    return { ok: true };
  }

  let count: number;
  try {
    ({ count } = await table.updateMany({
      where: { id: parsed.data.id, zoneId: null, poiId: null },
      data: { zoneId: resolved.zoneId, poiId: resolved.poiId },
    }));
  } catch (error) {
    throw toDatabaseError(`assigning ${label} location`, error);
  }

  if (count === 0) {
    // Nothing matched, which is either the refusal or a row that is not
    // there at all. One read, on the failure path only, so the message the
    // DM sees is true rather than merely the likelier of the two.
    let existing;
    try {
      existing = await table.findUnique({
        where: { id: parsed.data.id },
        select: { id: true },
      });
    } catch (error) {
      throw toDatabaseError(`assigning ${label} location`, error);
    }

    return existing
      ? {
          ok: false,
          code: "alreadyPlaced",
          errors: {
            zoneId: [fieldError("alreadyAtLocation")],
          },
        }
      : { ok: false, errors: { id: [fieldError(notFound)] } };
  }

  revalidateDashboard(page);
  return { ok: true };
}
