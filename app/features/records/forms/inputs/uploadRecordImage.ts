import FieldErrorKey, {
  FIELD_ERROR_KEYS,
} from "@/app/lib/definitions/types/FieldErrorKey";
import {
  ALLOWED_IMAGE_CONTENT_TYPES,
  MAX_IMAGE_BYTES,
} from "@/app/lib/storage/imageUploadRules";

const UPLOAD_ROUTE = "/api/record-images";

const knownErrorKeys: ReadonlySet<string> = new Set(FIELD_ERROR_KEYS);

export type RecordImageUpload =
  { ok: true; id: number } | { ok: false; error: FieldErrorKey };

/** The upload route's refusal, or `imageStoreFailed` for anything unreadable. */
async function refusalOf(response: Response): Promise<FieldErrorKey> {
  try {
    const body = (await response.json()) as { error?: unknown };
    if (typeof body.error === "string" && knownErrorKeys.has(body.error)) {
      return body.error as FieldErrorKey;
    }
  } catch {
    // Not JSON — a proxy error page, say. Reported as a failed store.
  }
  return "imageStoreFailed";
}

/**
 * Refuses a file the server would refuse anyway, to spare a pointless
 * upload; the server check is the rule.
 */
export function localImageRefusal(file: File): FieldErrorKey | null {
  if (!ALLOWED_IMAGE_CONTENT_TYPES.includes(file.type)) {
    return "imageUnsupportedType";
  }
  return file.size > MAX_IMAGE_BYTES ? "imageTooLarge" : null;
}

/**
 * Uploads a record image through the authenticated route, not a Server
 * Action, whose body is capped at 1 MB (ADR-0017).
 */
export async function uploadRecordImage(
  file: File
): Promise<RecordImageUpload> {
  const body = new FormData();
  body.set("file", file);
  const response = await fetch(UPLOAD_ROUTE, { method: "POST", body });
  if (!response.ok) return { ok: false, error: await refusalOf(response) };
  const { id } = (await response.json()) as { id: number };
  return { ok: true, id };
}
