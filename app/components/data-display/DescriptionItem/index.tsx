import { ReactNode } from "react";

interface DescriptionItemProps {
  label: string;
  // Always the output of a PageMeta `getDatum`, which is `string | ReactNode`.
  value: ReactNode;
}

// Rendered on a record card's `surface-raised` panel (SPEC-035 T3): the label
// is the muted one, as a `<dt>` would be, and the value reads in plain ink.
// Until T3 the cards were dark and the value was the grey (TD-155, TD-157).
const DescriptionItem = ({ label, value }: DescriptionItemProps) => (
  <div className="flex">
    <div className="w-[110px] text-ink-muted">{label}:</div>
    <div className="flex-1">{value}</div>
  </div>
);

export default DescriptionItem;
