import { dayOfYear } from "./dayOfYear";
import type Season from "./Season";

/**
 * The season of a universal day, split at the solstices and equinoxes of
 * the 365-day year (SPEC-036 §5.4): spring from 21 March, summer from
 * 21 June, autumn from 23 September, winter from 21 December. The world's
 * weather leans on it; nothing else does.
 */
export function seasonOf(universalDay: number): Season {
  const day = dayOfYear(universalDay);
  // 0-based days of the year: 21 Mar = 79, 21 Jun = 171, 23 Sep = 265,
  // 21 Dec = 354.
  if (day < 79 || day >= 354) return "winter";
  if (day < 171) return "spring";
  if (day < 265) return "summer";
  return "autumn";
}
