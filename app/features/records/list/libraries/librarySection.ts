import type { ReactNode } from "react";

import type { SearchParamsInput } from "@/app/lib/data/validateParams";
import type RecordLinkDomain from "@/app/lib/definitions/types/RecordLinkDomain";

/** One domain's public card library, with what it needs resolved around it. */
export interface LibrarySection {
  library: ReactNode;
  /** Formatted values whose record links resolve in one batch (SPEC-019 T5). */
  linkValues?: readonly (string | null | undefined)[];
  /** The rows' "Citato nelle sessioni" (SPEC-039 T4). */
  mentions?: { domain: RecordLinkDomain; items: readonly { id: number }[] };
}

/**
 * Fetches one domain's rows and builds its section. Each loader calls its
 * own typed fetch, so no row is widened to `ListItem` and cast back.
 */
export type LibraryLoader = (
  searchParams: SearchParamsInput,
  system: string
) => Promise<LibrarySection | null>;
