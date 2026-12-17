const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Whether `value` is a real Gregorian date written `YYYY-MM-DD`, the shape
 * an `<input type="date">` reports: "2026-02-30" and "2026-2-3" are not.
 * For real-world dates only (SPEC-039's date played); in-world dates are
 * universal days (ADR-0015).
 */
export default function isCalendarDate(value: string): boolean {
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(0);
  // `setUTCFullYear`, not `Date.UTC`, which reads years 0–99 as 1900–1999.
  date.setUTCFullYear(year, monthIndex, day);
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === monthIndex &&
    date.getUTCDate() === day
  );
}
