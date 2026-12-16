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
 * feed. Only Daggerheart records carry `origin`, and the SRD 5.2.1
 * statement would attribute them to the wrong licensor, so they do not
 * bring it in; the DPCGL's own statement (§4.1) is the DM's to add before
 * sharing anything, since sharing is what triggers its release of claims.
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
      "## Records marked as SRD references",
      "These records were entered by the setting's author as references to System Reference Document content; every other record is the author's own.",
      references
        .map(({ pageType, name }) => `- ${pageType}: ${escapeInline(name)}`)
        .join("\n")
    );
  }
  return `${blocks.join("\n\n")}\n`;
}
