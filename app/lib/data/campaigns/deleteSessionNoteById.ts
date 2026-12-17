"use server";

import requireDm from "@/app/lib/auth/requireDm";
import prisma from "@/app/lib/connections/prisma";
import NotFoundError from "@/app/lib/errors/NotFoundError";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";
import { revalidateDashboard } from "@/app/lib/utils/revalidateDashboard";

/**
 * Deletes a diary entry (SPEC-039 §5.2, T3) and, by the schema's cascade,
 * its mention rows (ADR-0026). DM-only. Same shape as `deleteSceneById`:
 * the list asks first, then calls this.
 */
export default async function deleteSessionNoteById(id: number): Promise<void> {
  await requireDm();

  if (!Number.isInteger(id) || id <= 0)
    throw new NotFoundError("SessionNote", id);

  let deleted;
  try {
    deleted = await prisma.sessionNote.deleteMany({ where: { id } });
  } catch (error) {
    throw toDatabaseError("deleting a session note", error);
  }
  if (deleted.count === 0) throw new NotFoundError("SessionNote", id);

  revalidateDashboard("campaign/[campaignId]");
}
