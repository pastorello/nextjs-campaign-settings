import type { ReactNode } from "react";

/**
 * A list with nothing to show (SPEC-037 §5.6): a titled panel with one line
 * on what the section holds, and — for a DM only, decided by the caller —
 * the action that fills it ("Crea il primo…"). A filter that matches nothing
 * uses it too, with "Azzera filtri" as the action.
 */
export default function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <section
      data-testid="empty-state"
      className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-rule-strong bg-surface-alt px-6 py-16 text-center"
    >
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 64 64"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-20 text-ornament"
      >
        <path d="M18 14h24l6 6v30H18z" />
        <path d="M42 14v6h6M24 28h16M24 35h16M24 42h10" />
        <circle cx="32" cy="32" r="29" strokeDasharray="3 5" />
      </svg>
      <h2 className="font-display text-2xl font-bold text-ink">{title}</h2>
      <p className="m-0 max-w-[520px] text-lg text-ink-muted">{description}</p>
      {action && (
        <div className="mt-1 flex flex-wrap justify-center gap-3">{action}</div>
      )}
    </section>
  );
}
