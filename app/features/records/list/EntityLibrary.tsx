import type { ReactNode } from "react";

import type PageType from "@/app/lib/definitions/types/PageType";
import type { SearchParamsInput } from "@/app/lib/data/validateParams";
import ResolvedRecordLinks from "@/app/features/richText/ResolvedRecordLinks";
import ResolvedSessionMentions from "@/app/features/sessionMentions/ResolvedSessionMentions";
import ResolvedPins from "@/app/features/pins/ResolvedPins";
import { DAGGERHEART_LIBRARIES } from "./libraries/daggerheartLibraries";
import { FIVE_E_LIBRARIES } from "./libraries/fiveELibraries";
import type { LibraryLoader, LibrarySection } from "./libraries/librarySection";

const LIBRARIES: Record<PageType, LibraryLoader> = {
  ...FIVE_E_LIBRARIES,
  ...DAGGERHEART_LIBRARIES,
};

interface EntityLibraryProps {
  pageType: PageType;
  /** The route's game system: record links resolve within it (SPEC-019). */
  system: string;
  searchParams?: SearchParamsInput | undefined;
}

function wrapSection(section: LibrarySection, system: string): ReactNode {
  const { library, linkValues, mentions } = section;
  const linked = linkValues ? (
    <ResolvedRecordLinks values={linkValues} system={system}>
      {library}
    </ResolvedRecordLinks>
  ) : (
    library
  );
  if (!mentions) return linked;
  return (
    <ResolvedSessionMentions
      records={mentions.items.map(({ id }) => ({
        domain: mentions.domain,
        id,
      }))}
      system={system}
    >
      {linked}
    </ResolvedSessionMentions>
  );
}

/**
 * Fetches a domain's rows and hands them to its card library (TD-30), so
 * the page's `<Suspense>` has something to suspend on: the libraries are
 * client components and cannot await. A DM's list of a pinnable domain
 * gets a pin toggle on every row (SPEC-040 T3), which `ResolvedPins`
 * decides.
 */
export default async function EntityLibrary({
  pageType,
  system,
  searchParams,
}: EntityLibraryProps) {
  const section = await LIBRARIES[pageType](searchParams ?? {}, system);
  return (
    <ResolvedPins domain={pageType} system={system}>
      {section && wrapSection(section, system)}
    </ResolvedPins>
  );
}
