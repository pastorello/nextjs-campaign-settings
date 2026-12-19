import updateZoneMap from "@/app/lib/data/maps/updateZoneMap";

export type UploadPlaceMapResult =
  | { ok: true; mapImage: string }
  | { ok: false; error: "uploadFailed" | "saveFailed" };

/**
 * Uploads a map image (ADR-0008), then points the place at it. The two
 * failures stay apart because only the second leaves an orphan upload.
 */
export async function uploadPlaceMap(
  placeId: number,
  file: File
): Promise<UploadPlaceMapResult> {
  const body = new FormData();
  body.set("file", file);
  const response = await fetch("/api/maps/upload", { method: "POST", body });
  if (!response.ok) return { ok: false, error: "uploadFailed" };
  const { id: mapImage } = (await response.json()) as { id: string };
  const result = await updateZoneMap({ id: placeId, mapImage });
  if (!result.ok) return { ok: false, error: "saveFailed" };
  return { ok: true, mapImage };
}
