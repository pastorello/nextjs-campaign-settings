import type SessionMention from "@/app/lib/definitions/interfaces/campaign/SessionMention";

/**
 * The diary entries that link to each record of a page, keyed by
 * `recordLinkKey` (`"npc:42"`), newest first. A record with no entry has no
 * key (SPEC-039 §5.3.4: no block at all).
 */
type SessionMentions = Record<string, SessionMention[]>;

export default SessionMentions;
