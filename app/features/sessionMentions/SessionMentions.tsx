"use client";

import { useContext } from "react";

import type RecordLinkDomain from "@/app/lib/definitions/types/RecordLinkDomain";
import SessionMentionsContext from "./SessionMentionsContext";

/**
 * Where a record's "Citato nelle sessioni" block goes (SPEC-039 §5.3, T4).
 * What it lists, and how, is the nearest `SessionMentionsProvider`'s; with
 * none above, or no entry for this record, nothing renders — not an empty
 * state (§5.3.4).
 */
export default function SessionMentions({
  domain,
  id,
  headingLevel = "h4",
}: {
  domain: RecordLinkDomain;
  id: number;
  headingLevel?: "h2" | "h3" | "h4";
}) {
  const render = useContext(SessionMentionsContext);
  return render ? render(domain, id, headingLevel) : null;
}
