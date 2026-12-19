import type { ReactNode } from "react";

import { Eyebrow } from "@/app/components/typography/Eyebrow";
import Card from "@/app/components/cards/Card";

/** The small-caps label used above a value in a data card. */

export interface DataCardEntry {
  label: string;
  value: ReactNode;
  /** A big figure (Evasione 9) rather than a line of text. */
  isFigure?: boolean;
}

/**
 * A record's key data at a glance (SPEC-037 §5.7): a small-caps title and
 * label/value pairs, the figures (a class's Evasion and Hit Points) side by
 * side in Cinzel, the rest stacked. An entry without a value is left out.
 */
const DataCard = ({
  title,
  entries,
  children,
}: {
  title: string;
  entries: DataCardEntry[];
  /** Anything after the pairs, such as an emblem. */
  children?: ReactNode;
}) => {
  const shown = entries.filter(
    ({ value }) => value !== null && value !== undefined && value !== ""
  );
  const figures = shown.filter(({ isFigure }) => isFigure);
  const lines = shown.filter(({ isFigure }) => !isFigure);
  return (
    <Card isCompact className="flex flex-col gap-4">
      <Eyebrow as="h2">{title}</Eyebrow>
      {figures.length > 0 && (
        <dl className="grid grid-cols-2 gap-3">
          {figures.map(({ label, value }) => (
            <div key={label} className="rounded-md bg-surface-sunken p-3">
              <Eyebrow as="dt">{label}</Eyebrow>
              <dd className="font-display text-3xl font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {lines.length > 0 && (
        <dl className="flex flex-col gap-3">
          {lines.map(({ label, value }) => (
            <div key={label}>
              <Eyebrow as="dt">{label}</Eyebrow>
              <dd className="mt-1">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {children}
    </Card>
  );
};

export default DataCard;
