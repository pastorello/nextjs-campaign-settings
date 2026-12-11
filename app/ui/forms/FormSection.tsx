import { ReactNode } from "react";
import clsx from "clsx";

interface FormSectionProps {
  title: string;
  /** One line under the title on what the section is for. */
  description?: string | undefined;
  /**
   * Two columns from `sm` up, for pairs of short fields; a child that should
   * span the row (a rich-text editor, an image) takes `sm:col-span-2`.
   */
  columns?: 1 | 2;
  children: ReactNode;
}

/**
 * One titled card of a creation or edit form (SPEC-037 §5.5): forms are a
 * single column of these, instead of each domain's own grid of percentages.
 * Which fields go in which section stays in the domain's form (TD-09); this
 * is only the frame.
 */
export default function FormSection({
  title,
  description,
  columns = 1,
  children,
}: FormSectionProps) {
  return (
    // No accessible name on the section, deliberately: titles such as
    // "Descrizione" or "Attacco" are also field labels, and a named region
    // would answer `getByLabel` for them too. The heading carries the
    // structure.
    <section className="flex flex-col gap-4 rounded-lg border border-rule bg-surface-raised px-5 py-5 sm:px-7 sm:py-6">
      <header>
        <h2 className="font-display text-lg font-semibold">{title}</h2>
        {description && (
          <p className="mt-0.5 text-[15px] text-ink-muted">{description}</p>
        )}
      </header>
      <div
        className={clsx("grid grid-cols-1 gap-4", {
          "sm:grid-cols-2": columns === 2,
        })}
      >
        {children}
      </div>
    </section>
  );
}
