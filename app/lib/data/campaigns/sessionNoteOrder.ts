import type { Prisma } from "@/generated/prisma/client";

/**
 * The diary's order (SPEC-039 §5.2): by date played, then by creation —
 * the DM's list, the player's, and which page holds an entry.
 */
const SESSION_NOTE_ORDER = [
  { playedOn: "desc" },
  { createdAt: "desc" },
  { id: "desc" },
] as const satisfies Prisma.sessionNoteOrderByWithRelationInput[];

export default SESSION_NOTE_ORDER;
