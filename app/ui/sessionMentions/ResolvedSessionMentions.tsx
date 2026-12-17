import { ReactNode } from "react";

import fetchSessionMentions, {
  type MentionedRecord,
} from "@/app/lib/data/campaigns/fetchSessionMentions";
import getVisibilityScope from "@/app/lib/data/visibility/getVisibilityScope";
import SessionMentionsProvider from "./SessionMentionsProvider";

/**
 * The server half of "Citato nelle sessioni" (SPEC-039 T4): reads, in one
 * query, the diary entries that link to each record the page shows, in the
 * reader's scope — every campaign of the system for the DM, the shared
 * entries of their campaign for a player — and mounts
 * `SessionMentionsProvider` around `children`, where each record's
 * `SessionMentions` block finds its own.
 */
export default async function ResolvedSessionMentions({
  records,
  system,
  children,
}: {
  records: readonly MentionedRecord[];
  system: string;
  children: ReactNode;
}) {
  const scope = await getVisibilityScope();
  const mentions = await fetchSessionMentions(records, system, scope);
  return (
    <SessionMentionsProvider
      mentions={mentions}
      reader={scope.kind === "all" ? "dm" : "player"}
    >
      {children}
    </SessionMentionsProvider>
  );
}
