import pagesConfig from "@/app/lib/config/pagesConfig";
import { fieldMeta } from "@/app/lib/config/pageMetaFields";
import PageType from "@/app/lib/definitions/types/PageType";
import type { OptionTableName } from "@/app/lib/definitions/interfaces/meta/PageMeta";

/**
 * The fields a reveal reads its campaigns from. Campaigns are campaign
 * material and a reveal is about who sees what: both stay out of an export
 * (SPEC-033 §3).
 */
const CAMPAIGN_TABLES: ReadonlySet<OptionTableName> = new Set([
  "campaign",
  "dnd5eCampaign",
]);

/**
 * Every field of a page an export carries, in its page's order
 * (`pagesConfig`): all of them but the reveal fields. A field added to a
 * page is exported with no change here (SPEC-033 §5.3). The Markdown
 * (`markdownFields`) narrows this further; the structured rows
 * (`toRecordJson`) use it as it is.
 */
export default function exportFields(pageType: PageType): string[] {
  return pagesConfig[pageType].fields.filter((key) => {
    const meta = fieldMeta[key];
    if (meta === undefined) return false;
    return (
      meta.optionTable === undefined || !CAMPAIGN_TABLES.has(meta.optionTable)
    );
  });
}
