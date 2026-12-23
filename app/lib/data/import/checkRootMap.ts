import "server-only";

import prisma from "@/app/lib/connections/prisma";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";
import type ArchiveProblem from "@/app/lib/import/ArchiveProblem";
import type { SettingArchive } from "@/app/lib/import/readSettingArchive";
import { acceptedMapType } from "./storeArchiveImages";

/**
 * On an install with no world, the archive's root becomes the world, and
 * `fetchRootPlace` shows none without a map (TD-176): the geography page
 * would say there is no world, and creating one would be refused because
 * there is. So an absent or refused root map, which any other place is
 * imported without, refuses the archive here. With a world already there,
 * the root is only a place under it.
 */
export default async function checkRootMap(
  archive: SettingArchive
): Promise<ArchiveProblem[]> {
  const root = archive.places.find(({ parentId }) => parentId === null);
  if (root === undefined) return [];

  const map =
    root.mapImage === null ? undefined : archive.mapFiles.get(root.mapImage);
  if (map !== undefined && (await acceptedMapType(Buffer.from(map))) !== null) {
    return [];
  }

  let world;
  try {
    world = await prisma.zone.findFirst({
      where: { kind: "region", parentId: null },
      select: { id: true },
    });
  } catch (error) {
    throw toDatabaseError("checking for an existing world", error);
  }
  if (world !== null) return [];

  return [
    {
      entry: `data/places.json › id ${root.id} › mapImage`,
      code: "rootMapMissing",
      detail: root.title,
    },
  ];
}
