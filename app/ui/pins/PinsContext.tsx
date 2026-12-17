"use client";

import { createContext, ReactNode } from "react";

import type PinnableDomain from "@/app/lib/definitions/types/PinnableDomain";

/** Draws one record's pin toggle. */
export type RenderPinToggle = (
  domain: PinnableDomain,
  id: number,
  name: string
) => ReactNode;

/**
 * The signed-in DM's pins for the list a page shows (SPEC-040 T3), put
 * there by `PinsProvider` as a render function, like
 * `SessionMentionsContext`: the rows that place the toggle need not import
 * the Server Actions it calls. Absent — a player's page, a domain that
 * cannot be pinned, a row outside a list — means no toggle anywhere below
 * (§5.5).
 */
const PinsContext = createContext<RenderPinToggle | null>(null);

export default PinsContext;
