"use client";

import { createContext, ReactNode } from "react";

import type RecordLinkDomain from "@/app/lib/definitions/types/RecordLinkDomain";

/** Draws one record's "Citato nelle sessioni", or nothing. */
export type RenderSessionMentions = (
  domain: RecordLinkDomain,
  id: number,
  headingLevel: "h2" | "h3" | "h4"
) => ReactNode;

/**
 * The diary entries that link to the records of a page (SPEC-039 T4), put
 * there by `SessionMentionsProvider` as a render function, like
 * `RecordLinkContext`: the rows that place the block need not import the
 * links and formatting it draws with. Absent — a page that did not ask —
 * means no block anywhere below.
 */
const SessionMentionsContext = createContext<RenderSessionMentions | null>(
  null
);

export default SessionMentionsContext;
