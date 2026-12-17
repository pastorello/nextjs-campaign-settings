"use server";

import checkRevealCampaigns from "@/app/lib/data/visibility/checkRevealCampaigns";
import { revealedToUpdate } from "@/app/lib/data/visibility/revealedToWrite";
import checkRecordImageReference from "@/app/lib/data/recordImages/checkRecordImageReference";
import releaseReplacedRecordImage from "@/app/lib/data/recordImages/releaseReplacedRecordImage";
import toFieldErrors from "@/app/lib/data/validation/toFieldErrors";
import prisma from "@/app/lib/connections/prisma";
import requireDm from "@/app/lib/auth/requireDm";
import PageType from "@/app/lib/definitions/types/PageType";
import MutationResult from "@/app/lib/definitions/types/MutationResult";
import { buildUpdateSchema } from "../validation/buildEntitySchema";
import dropAliasEqualToStoredName from "@/app/lib/data/validation/dropAliasEqualToStoredName";
import { revalidateDashboard } from "@/app/lib/utils/revalidateDashboard";
import MagicItem from "../../definitions/interfaces/magicitem/MagicItem";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";

export default async function updateMagicItem(
  formData: MagicItem
): Promise<MutationResult> {
  await requireDm();

  const parsed = buildUpdateSchema(PageType.MagicItem).safeParse(formData);
  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }

  // SPEC-041 §5.1: an update posting only the aliases is checked against
  // the stored name, which the schema could not see.
  const resolved = await dropAliasEqualToStoredName(
    parsed.data,
    "magic item",
    (id) =>
      prisma.magicitems
        .findUnique({ where: { id }, select: { name: true } })
        .then((row) => row?.name)
  );
  // Written from `parsed.data`, never the raw payload: it holds only the
  // declared keys the payload carried, already coerced (TD-122). The schema is
  // built from a runtime field list, so its output type is widened; this is
  // the one assertion that narrows it back.
  const { id, ...data } = resolved as Partial<Omit<MagicItem, "image">> & {
    id: number;
  };

  const imageErrors = await checkRecordImageReference(data.imageId, {
    relation: "magicItem",
    id,
  });
  if (imageErrors) return { ok: false, errors: imageErrors };

  // SPEC-022 T6: the campaigns this record is revealed to, which exist and
  // fit the catalogue's system; replaced as a set when the payload carries it.
  const { revealedToDnd5e: revealedTo, ...fields } = data;
  const revealErrors = await checkRevealCampaigns(revealedTo, {
    field: "revealedToDnd5e",
    system: "dnd5e",
  });
  if (revealErrors) return { ok: false, errors: revealErrors };

  // The image this save replaces or removes, when the payload touches the
  // field at all — deleted only once the update has committed, so a failed
  // save keeps the record's previous image (SPEC-020 §5).
  let previousImageId: number | null | undefined;
  try {
    if (data.imageId !== undefined) {
      previousImageId = (
        await prisma.magicitems.findUnique({
          where: { id },
          select: { imageId: true },
        })
      )?.imageId;
    }
    await prisma.magicitems.update({
      where: { id },
      data: { ...fields, ...(await revealedToUpdate(revealedTo)) },
    });
  } catch (error) {
    throw toDatabaseError("updating magic item", error);
  }

  await releaseReplacedRecordImage(previousImageId, data.imageId);

  revalidateDashboard("magicitems");
  return { ok: true };
}
