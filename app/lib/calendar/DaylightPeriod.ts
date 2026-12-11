/**
 * The rough light of an hour of the day, as the DM would describe it at the
 * table (SPEC-036 §5.3). Identifiers, not display strings: the words are UI
 * copy and come from the message catalogues.
 */
export const DAYLIGHT_PERIODS = [
  "dawn",
  "morning",
  "noon",
  "afternoon",
  "sunset",
  "evening",
  "midnight",
  "deepNight",
] as const;

type DaylightPeriod = (typeof DAYLIGHT_PERIODS)[number];

export default DaylightPeriod;
