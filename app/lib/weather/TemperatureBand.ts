/**
 * Pathfinder 2e's temperature categories (GM Core, "Temperature"), coldest
 * first (SPEC-036 §5.5). Identifiers, not display strings: names, ranges
 * and effects are UI copy in the message catalogues; the mechanics are
 * restated in `docs/domain/pathfinder2.md`, "Environment".
 */
export const TEMPERATURE_BANDS = [
  "incredibleCold",
  "extremeCold",
  "severeCold",
  "mildCold",
  "normal",
  "mildHeat",
  "severeHeat",
  "extremeHeat",
  "incredibleHeat",
] as const;

type TemperatureBand = (typeof TEMPERATURE_BANDS)[number];

export default TemperatureBand;

/** A campaign that never picked one reads as this. */
export const DEFAULT_TEMPERATURE_BAND: TemperatureBand = "normal";

/** Steps from "normal": negative is colder, positive hotter (−4 … 4). */
export function temperatureStep(band: TemperatureBand): number {
  return TEMPERATURE_BANDS.indexOf(band) - TEMPERATURE_BANDS.indexOf("normal");
}

export function isTemperatureBand(value: unknown): value is TemperatureBand {
  return (TEMPERATURE_BANDS as readonly unknown[]).includes(value);
}
