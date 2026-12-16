import PageType from "@/app/lib/definitions/types/PageType";
import ListItem from "@/app/lib/definitions/interfaces/ListItem";
import OptionBundle from "@/app/lib/definitions/types/OptionBundle";

/** A row read straight from a table, column by column. */
export type TableRow = Record<string, unknown>;

/** A record image's row (ADR-0017): the file the archive copies. */
export interface SettingImage {
  id: number;
  displayKey: string;
  mimeType: string;
  width: number;
  height: number;
}

/**
 * Everything the setting archive is built from (SPEC-033 T3), as read by
 * `fetchSettingData`: each domain's list rows — with their location and
 * inline collections attached under `archiveExtraKeys` — the places and
 * landmarks, the record images those rows name, and each page's option
 * bundle for the Markdown's labels.
 */
interface SettingData {
  domains: Record<PageType, ListItem[]>;
  places: TableRow[];
  landmarks: TableRow[];
  images: SettingImage[];
  bundles: Record<PageType, OptionBundle>;
}

export default SettingData;
