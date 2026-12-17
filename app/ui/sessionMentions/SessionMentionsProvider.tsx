"use client";

import { ReactNode, useCallback } from "react";
import { useFormatter, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import useGameSystem from "@/app/lib/hooks/useGameSystem";
import type SessionMention from "@/app/lib/definitions/interfaces/campaign/SessionMention";
import type SessionMentions from "@/app/lib/definitions/types/SessionMentions";
import recordLinkKey from "@/app/lib/utils/richText/recordLinkKey";
import sessionNoteHref, {
  type SessionNoteReader,
} from "@/app/lib/utils/campaigns/sessionNoteHref";
import { dataLabelClass } from "@/app/ui/containers/DataCard";
import SessionMentionsContext, {
  type RenderSessionMentions,
} from "./SessionMentionsContext";

/**
 * Hands the mentions a page resolved server-side to the `SessionMentions`
 * blocks below it, which sit in client components (the library rows), hence
 * a context rather than a prop through every card.
 *
 * Each block is "Citato nelle sessioni" (SPEC-039 §5.3): the diary entries
 * whose body links to the record, newest first, each with its title (a link
 * to the entry — the DM's campaign page, or a player's "Diario"), date
 * played and campaign.
 */
export default function SessionMentionsProvider({
  mentions,
  reader,
  children,
}: {
  mentions: SessionMentions;
  reader: SessionNoteReader;
  children: ReactNode;
}) {
  const t = useTranslations("sessionNote.mentions");
  const format = useFormatter();
  const system = useGameSystem();

  const render = useCallback<RenderSessionMentions>(
    (domain, id, Heading) => {
      const entries: SessionMention[] | undefined =
        mentions[recordLinkKey(domain, id)];
      if (!entries || entries.length === 0) return null;
      return (
        <section
          className="mt-3 flex flex-col gap-1 border-t border-rule pt-3"
          data-testid="session-mentions"
        >
          <Heading className={dataLabelClass}>{t("title")}</Heading>
          <ul className="flex flex-col gap-1">
            {entries.map((mention) => (
              <li key={mention.noteId} className="text-sm">
                <Link
                  href={sessionNoteHref(system, reader, mention)}
                  // Underlined: in a line of muted text, colour alone does not
                  // mark a link (axe link-in-text-block).
                  className="text-accent underline"
                >
                  {mention.title}
                </Link>
                <span className="text-ink-muted">
                  {" · "}
                  <time dateTime={mention.playedOn}>
                    {format.dateTime(
                      new Date(`${mention.playedOn}T00:00:00.000Z`),
                      { dateStyle: "long", timeZone: "UTC" }
                    )}
                  </time>
                  {" · "}
                  {mention.campaignTitle}
                </span>
              </li>
            ))}
          </ul>
        </section>
      );
    },
    [format, mentions, reader, system, t]
  );

  return (
    <SessionMentionsContext.Provider value={render}>
      {children}
    </SessionMentionsContext.Provider>
  );
}
