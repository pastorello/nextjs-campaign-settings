import collectRecordLinks from "@/app/lib/utils/richText/collectRecordLinks";

export interface SessionNoteMentionRow {
  domain: string;
  recordId: number;
}

/**
 * The mention rows a session note's body implies (ADR-0026): one per
 * distinct record link, read with the same parser that resolves a page's
 * links (`collectRecordLinks`). Called on the already sanitised body, so
 * only links that will render count. `null`, plain text and a body with no
 * links give none.
 */
export default function sessionNoteMentions(
  body: string | null | undefined
): SessionNoteMentionRow[] {
  return collectRecordLinks([body]).map(({ domain, id }) => ({
    domain,
    recordId: id,
  }));
}
