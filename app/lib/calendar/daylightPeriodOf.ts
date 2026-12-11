import { daylightHours } from "./daylightHours";
import type DaylightPeriod from "./DaylightPeriod";

/**
 * The rough light at an hour (0–23) of a universal day (SPEC-036 §5.3). The
 * hour of dawn and the hour before it are "dawn", likewise around sunset;
 * noon is 12:00 and midnight 00:00; between them come morning, afternoon,
 * evening and, from 01:00 until the hour before dawn, the deep night. Dawn
 * and sunset move with the season (`daylightHours`), so 06:00 is dawn in
 * spring, still deep night in winter and full morning in summer.
 */
export function daylightPeriodOf(
  universalDay: number,
  hour: number
): DaylightPeriod {
  const { sunrise, sunset } = daylightHours(universalDay);
  const dawn = Math.round(sunrise);
  const dusk = Math.round(sunset);

  if (hour === 0) return "midnight";
  if (hour === 12) return "noon";
  if (hour === dawn - 1 || hour === dawn) return "dawn";
  if (hour === dusk - 1 || hour === dusk) return "sunset";
  if (hour < dawn) return "deepNight";
  if (hour < 12) return "morning";
  if (hour < dusk) return "afternoon";
  return "evening";
}
