"use client";

import { useEffect, useState } from "react";

import fetchPlaceSessionMentions from "@/app/lib/data/campaigns/fetchPlaceSessionMentions";
import type SessionMention from "@/app/lib/definitions/interfaces/campaign/SessionMention";
import type { SessionNoteReader } from "@/app/lib/utils/campaigns/sessionNoteHref";
import useGameSystem from "@/app/lib/hooks/useGameSystem";
import recordLinkKey from "@/app/lib/utils/richText/recordLinkKey";
import SessionMentions from "./SessionMentions";
import SessionMentionsProvider from "./SessionMentionsProvider";

/**
 * A place's "Citato nelle sessioni" (SPEC-039 T4), in its map popover: the
 * map is client-side, so the entries load through a Server Action when the
 * popover opens, then render as on every other record. Nothing while
 * loading, on a failure, or with no entry.
 */
export default function PlaceSessionMentions({ zoneId }: { zoneId: number }) {
  const system = useGameSystem();
  const [loaded, setLoaded] = useState<{
    zoneId: number;
    mentions: SessionMention[];
    reader: SessionNoteReader;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const read = async () => {
      try {
        const result = await fetchPlaceSessionMentions(zoneId, system);
        // Defensive: a missing answer reads as no entry.
        if (!cancelled && result) setLoaded({ zoneId, ...result });
      } catch (error) {
        console.error("Failed to read a place's session mentions:", error);
      }
    };
    void read();
    return () => {
      cancelled = true;
    };
  }, [system, zoneId]);

  if (
    !loaded ||
    loaded.zoneId !== zoneId ||
    !Array.isArray(loaded.mentions) ||
    loaded.mentions.length === 0
  ) {
    return null;
  }
  return (
    <SessionMentionsProvider
      mentions={{ [recordLinkKey("places", zoneId)]: loaded.mentions }}
      reader={loaded.reader}
    >
      <div className="mb-3">
        <SessionMentions domain="places" id={zoneId} />
      </div>
    </SessionMentionsProvider>
  );
}
