/**
 * Why an archive, or one entry of it, cannot be imported (SPEC-033 §5
 * Import step 3). `entry` names where: a file of the zip, with the record
 * and field when the problem is in a row (`data/npc.json › #3 › name`), so
 * the DM can find it. A code, not a sentence: the import page (T6) words it
 * in the DM's language.
 */
export type ArchiveProblemCode =
  | "archiveTooLarge"
  | "notAZip"
  | "unreadableZip"
  | "tooManyEntries"
  | "unsafePath"
  | "duplicateEntry"
  | "entryTooLarge"
  | "missingManifest"
  | "newerFormat"
  | "invalidManifest"
  | "missingData"
  | "invalidJson"
  | "invalidFile"
  | "invalidRecord"
  | "duplicateId"
  | "countMismatch"
  | "missingReference"
  | "placeCycle"
  | "locationMismatch"
  | "sharedImage"
  | "severalRoots"
  | "rootNotRegion"
  | "rootMapMissing";

interface ArchiveProblem {
  entry: string;
  code: ArchiveProblemCode;
  /** What exactly: the validator's message, the version needed, a count. */
  detail?: string;
}

export default ArchiveProblem;
