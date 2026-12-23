import type { ImportAction, ImportActionResult } from "./useImportSteps";

const IMPORT_ROUTE = "/api/import";

/**
 * Sends an archive to the import route. A refused archive (422) is an answer
 * like a summary; anything else, such as an expired session, throws.
 */
async function post(url: string, body: FormData): Promise<ImportActionResult> {
  const response = await fetch(url, { method: "POST", body });
  if (!response.ok && response.status !== 422) {
    throw new Error(`Import failed with status ${response.status}`);
  }
  return (await response.json()) as ImportActionResult;
}

/** The dry run: writes nothing. */
export const previewSettingArchive: ImportAction = (formData) =>
  post(`${IMPORT_ROUTE}?dryRun=1`, formData);

/** The import itself. */
export const importSettingArchive: ImportAction = (formData) =>
  post(IMPORT_ROUTE, formData);
