import PageType from "@/app/lib/definitions/types/PageType";
import ListItem from "@/app/lib/definitions/interfaces/ListItem";
import DhOrigin from "@/app/lib/definitions/enums/daggerheart/DhOrigin";
import type { NoticeReason } from "./exportManifest";
import { recordName } from "./renderRecordMarkdown";
import { escapeInline } from "./markdownText";

/**
 * The SRD 5.2.1's attribution statement, exactly as its legal page asks for
 * it (`docs/domain/licensing.md` §3) and as `NOTICE.md` at the repository
 * root holds it — `settingNotice.test.ts` keeps the two equal.
 */
export const SRD_5_2_1_STATEMENT =
  'This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.';

/**
 * The DPCGL 2.0's attribution for Daggerheart SRD material (§4.1 a–e),
 * worded as the licence's own Daggerheart example (DPCGL 2.0, "Last Updated
 * 8/05/2026", checked 2026-12-16), plus the licence's link (§4.1 d), which
 * the example leaves out. The DM approved the standard wording on
 * 2026-12-16. How the author changed the material (§4.1 e) is the record
 * list under it. Re-read the licence before relying on this: DRP amends it
 * at will (`docs/domain/licensing.md` §7).
 */
export const DPCGL_STATEMENT =
  "This product includes materials from the Daggerheart System Reference Document 2.0, © Critical Role, LLC. under the terms of the Darrington Press Community Gaming (DPCGL) License. More information can be found at https://www.daggerheart.com. There are no previous modifications by others.";

/** Where the DPCGL can be read (§4.1 d) and the SRD found (§4.1 c). */
const DPCGL_LINKS =
  "The DPCGL is available at https://darringtonpress.com/license/, and the Daggerheart System Reference Document at https://www.daggerheart.com/srd/.";

/** The 5e catalogues SRD text would come from (SPEC-033 §5.6). */
const DND5E_CATALOGUES: readonly PageType[] = [
  PageType.Spell,
  PageType.MagicItem,
  PageType.Treasure,
];

/** The records the DM marked as SRD references, by domain. */
function srdReferences(domains: Record<PageType, ListItem[]>) {
  return Object.values(PageType).flatMap((pageType) =>
    domains[pageType]
      .filter((record) => record.origin === DhOrigin.SrdReference)
      .map((record) => ({ pageType, name: recordName(record) }))
  );
}

/**
 * Why the archive needs `NOTICE.md` (SPEC-033 §5.6), in the manifest's
 * terms: it holds records of a 5e SRD catalogue — the app cannot tell the
 * DM's own spell from one copied out of the SRD, so it attributes whenever
 * there could be SRD text — or records marked as SRD references.
 */
export function noticeReasons(
  domains: Record<PageType, ListItem[]>
): NoticeReason[] {
  const reasons: NoticeReason[] = [];
  if (DND5E_CATALOGUES.some((pageType) => domains[pageType].length > 0)) {
    reasons.push("dnd5eCatalogue");
  }
  if (srdReferences(domains).length > 0) reasons.push("srdReference");
  return reasons;
}

/**
 * The archive's `NOTICE.md`, or `null` when nothing calls for one. English
 * whatever the DM's locale: an attribution is quoted exactly. With 5e
 * catalogue records it carries the root `NOTICE.md`'s SRD 5.2.1 statement
 * (§5.6); with records marked as SRD references it lists them — the
 * "whether and how you modified it" that SPEC-018's `origin` flag exists to
 * feed — under the DPCGL's own attribution (§4.1). Only Daggerheart
 * records carry `origin`, so they never bring in the SRD 5.2.1 statement,
 * which would name the wrong licensor.
 */
export default function renderSettingNotice(
  domains: Record<PageType, ListItem[]>
): string | null {
  const reasons = noticeReasons(domains);
  if (reasons.length === 0) return null;

  const blocks = ["# Notices"];
  if (reasons.includes("dnd5eCatalogue")) blocks.push(SRD_5_2_1_STATEMENT);
  const references = srdReferences(domains);
  if (references.length > 0) {
    blocks.push(
      "## Daggerheart System Reference Document",
      DPCGL_STATEMENT,
      DPCGL_LINKS,
      "## Records marked as SRD references",
      "These records were entered by the setting's author as references to System Reference Document content, and may have been adapted by them; every other record is the author's own.",
      references
        .map(({ pageType, name }) => `- ${pageType}: ${escapeInline(name)}`)
        .join("\n")
    );
  }
  return `${blocks.join("\n\n")}\n`;
}
