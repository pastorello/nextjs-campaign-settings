import type { ReactNode } from "react";

/** One labelled line of a stat block: "Label: value". */
export default function StatBlockLine({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <p>
      <span className="font-semibold">{label}:</span> {children}
    </p>
  );
}
