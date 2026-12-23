"use server";

import fieldError from "@/app/lib/data/validation/fieldError";
import toFieldErrors from "@/app/lib/data/validation/toFieldErrors";
import { revalidateDashboard } from "@/app/lib/utils/revalidateDashboard";

import prisma from "@/app/lib/connections/prisma";
import requireDm from "@/app/lib/auth/requireDm";
import MutationResult from "@/app/lib/definitions/types/MutationResult";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";
import { checkPointPlacement, type PlacementErrors } from "./checkPlacement";
import { buildPoiUpdateSchema } from "../validation/poiSchema";
import type { PoiUpdateInput } from "../../definitions/interfaces/maps/Poi";

/**
 * Updates a POI (TD-14 / SPEC-002, reshaped by SPEC-008 T8). Each field is
 * spread into `data` only when the parsed payload actually carries it: an
 * omitted key leaves the column untouched.
 *
 * **No `zoneId` here (SPEC-017 T6).** It moved out of the update schema
 * entirely: a landmark's zone is its tree edge, and ADR-0012 gives the edge
 * one writer — `placeLandmark`, which also carries every attached entity's
 * `zoneId` along with it in the same transaction (ADR-0010). This function
 * could write it and did not maintain that agreement; nothing ever sent the
 * key, so deleting the capability costs nothing and closes the door.
 *
 * **A move runs SPEC-009 §7's placement check (TD-178)**, like every other
 * write of a position. Without it a landmark could be dragged into a sibling
 * area, and `checkAreaPlacement` then refused every edit of that area's
 * outline. The landmark's own zone is read from the row, never sent.
 *
 * Built field-by-field rather than `data: rest` for the same reason as
 * `createPoi`: under `exactOptionalPropertyTypes`, Zod's `.partial()`
 * infers every field as `T | undefined`, which does not structurally match
 * Prisma's update input types (`string | StringFieldUpdateOperationsInput`,
 * no bare `undefined`). Spreading `key !== undefined && { key }` keeps an
 * unset field out of the object entirely instead of present-and-`undefined`.
 */
export default async function updatePoi(
  formData: PoiUpdateInput
): Promise<MutationResult> {
  await requireDm();

  const parsed = buildPoiUpdateSchema().safeParse(formData);
  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }

  const { id, title, description, lat, lng, category } = parsed.data;

  if (lat !== undefined || lng !== undefined) {
    const errors = await checkMove(id, { lat, lng });
    if (errors) return { ok: false, errors };
  }

  try {
    await prisma.poi.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(lat !== undefined && { lat }),
        ...(lng !== undefined && { lng }),
        ...(category !== undefined && { category }),
      },
    });
  } catch (error) {
    throw toDatabaseError("updating poi", error);
  }

  revalidateDashboard("geography");
  return { ok: true };
}

/**
 * Whether the landmark may stand at its new position. A payload may carry one
 * coordinate alone, so the other comes from the row; a row with no position
 * has no other, and then there is no point to check. Coordinates resent
 * unchanged are not a move: a landmark that an older version let into an area
 * can still be renamed.
 */
async function checkMove(
  id: number,
  move: { lat: number | undefined; lng: number | undefined }
): Promise<PlacementErrors | null> {
  let landmark: {
    zoneId: number;
    lat: number | null;
    lng: number | null;
  } | null;
  try {
    landmark = await prisma.poi.findUnique({
      where: { id },
      select: { zoneId: true, lat: true, lng: true },
    });
  } catch (error) {
    throw toDatabaseError("updating poi", error);
  }
  if (landmark === null) return { id: [fieldError("landmarkNotFound")] };

  const lat = move.lat ?? landmark.lat;
  const lng = move.lng ?? landmark.lng;
  if (lat === null || lng === null) return null;
  if (lat === landmark.lat && lng === landmark.lng) return null;

  return checkPointPlacement({ parentId: landmark.zoneId, point: [lat, lng] });
}
