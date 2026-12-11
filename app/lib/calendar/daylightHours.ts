import { dayOfYear } from "./dayOfYear";
import { DAYS_PER_YEAR } from "./monthLengths";

/** 21 March, the spring equinox, as a 0-based day of the year. */
const SPRING_EQUINOX = 79;
/** Half the swing between the longest and the shortest day, in hours. */
const DAY_LENGTH_SWING = 3.5;

/**
 * Rough sunrise and sunset hours on a universal day (SPEC-036 §5.3): a
 * northern mid-latitude year, with a 12-hour day at the equinoxes, about
 * 15½ hours at midsummer and 8½ at midwinter, centred on noon. A fantasy
 * world needs a plausible feel, not an ephemeris — see
 * `docs/domain/calendar.md`, "Daylight".
 */
export function daylightHours(universalDay: number): {
  sunrise: number;
  sunset: number;
} {
  const angle =
    (2 * Math.PI * (dayOfYear(universalDay) - SPRING_EQUINOX)) / DAYS_PER_YEAR;
  const length = 12 + DAY_LENGTH_SWING * Math.sin(angle);
  return { sunrise: 12 - length / 2, sunset: 12 + length / 2 };
}
