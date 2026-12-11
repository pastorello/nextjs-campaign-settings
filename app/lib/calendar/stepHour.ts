import { mod } from "./mod";

/**
 * Moves a campaign's "now" by whole hours, carrying into the day: 23:00 + 1
 * is 00:00 of the next day, 00:00 − 1 is 23:00 of the day before
 * (SPEC-036 §5.2). Returns `null` when the step would go before the dawn of
 * time (universal day 0, 00:00).
 */
export function stepHour(
  universalDay: number,
  hour: number,
  delta: number
): { universalDay: number; hour: number } | null {
  const total = universalDay * 24 + hour + delta;
  if (total < 0) return null;
  return { universalDay: Math.floor(total / 24), hour: mod(total, 24) };
}
