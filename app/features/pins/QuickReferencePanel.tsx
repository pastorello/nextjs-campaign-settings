import { getTranslations } from "next-intl/server";

import PIN_RECORD_DOMAIN from "@/app/lib/config/pins/pinRecordDomain";
import fetchPinnedEntries from "@/app/lib/data/pins/fetchPinnedEntries";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import PageType from "@/app/lib/definitions/types/PageType";
import type PinnedEntry from "@/app/lib/definitions/types/PinnedEntry";
import richTextValuesOf from "@/app/lib/utils/richText/richTextValuesOf";

import EmptyState from "@/app/components/feedback/EmptyState";
import ResolvedRecordLinks from "@/app/features/richText/ResolvedRecordLinks";
import ResolvedSessionMentions from "@/app/features/sessionMentions/ResolvedSessionMentions";
import QuickReferenceDrawer from "./QuickReferenceDrawer";
import QuickReferenceList from "./QuickReferenceList";

/**
 * Every formatted text a pinned row shows: its fields', and for an
 * adversary or an environment its features' too, which are rows rather than
 * fields — the same values `EntityLibrary` resolves for each list.
 */
function richTextOf(entry: PinnedEntry): (string | null | undefined)[] {
  const fields = richTextValuesOf(entry.domain, [entry.item]);
  switch (entry.domain) {
    case PageType.DhAdversary:
      return [
        ...fields,
        ...(entry.item.features ?? []).map((feature) => feature.text),
      ];
    case PageType.DhEnvironment:
      return [
        ...fields,
        ...(entry.item.features ?? []).flatMap((feature) => [
          feature.text,
          feature.questions,
        ]),
      ];
    default:
      return fields;
  }
}

/**
 * The quick-reference panel (SPEC-040 §5.3), mounted by the `[system]`
 * layout for a DM only (§5.5) and drawn in the header: reads the DM's pins
 * in this system with their records, resolves the record links and "Citato
 * nelle sessioni" of every row in one batch each, as a list page does, and
 * hands the rows to the drawer. With no pins, the drawer holds the design
 * system's empty state.
 *
 * It renders with the layout, so a pin, an unpin or a move — each of which
 * revalidates the dashboard (ADR-0014) — comes back with the new list.
 */
export default async function QuickReferencePanel({
  system,
}: {
  system: GameSystem;
}) {
  const t = await getTranslations("quickReference.panel");
  const entries = await fetchPinnedEntries(system);

  // The providers sit outside the drawer, so their reads are done before
  // it mounts; context still reaches the dialog, which is portalled.
  return (
    <ResolvedSessionMentions
      records={entries.map((entry) => ({
        domain: PIN_RECORD_DOMAIN[entry.domain],
        id: entry.item.id,
      }))}
      system={system}
    >
      <ResolvedRecordLinks values={entries.flatMap(richTextOf)} system={system}>
        <QuickReferenceDrawer count={entries.length}>
          {entries.length === 0 ? (
            <EmptyState
              title={t("emptyTitle")}
              description={t("emptyDescription")}
            />
          ) : (
            <QuickReferenceList system={system} entries={entries} />
          )}
        </QuickReferenceDrawer>
      </ResolvedRecordLinks>
    </ResolvedSessionMentions>
  );
}
