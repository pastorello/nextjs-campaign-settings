/**
 * The header's selects (SPEC-037 §5.1): on the red band in the header's
 * first row, or on parchment in the mobile drawer and the account menu.
 */
export type SelectTone = "band" | "panel";

export const SELECT_TONE_CLASSES: Record<SelectTone, string> = {
  band: "min-h-10 w-full rounded-md border border-on-accent/50 bg-accent-strong px-3 text-base font-semibold text-on-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-accent",
  panel:
    "min-h-11 w-full rounded-md border border-rule-strong bg-surface-raised px-3 text-base font-medium text-ink hover:text-accent",
};
