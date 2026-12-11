"use client";

import useGameSystem from "@/app/lib/hooks/useGameSystem";
import { usePathname } from "@/i18n/navigation";

import { currentNavLocation, navSectionsFor } from "./navSections";

/**
 * The header's sections for this system and viewer, and the one the URL is
 * in (SPEC-037 §5.1). next-intl's `usePathname`, so the locale prefix is
 * already gone: with next/navigation's, no English page was ever
 * highlighted.
 */
export default function useNavLocation(player: boolean) {
  const system = useGameSystem();
  const pathname = usePathname();
  const sections = navSectionsFor(system, player);
  const location = currentNavLocation(sections, system, pathname);
  return { system, pathname, sections, location };
}
