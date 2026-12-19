import clsx from "clsx";
import type { ReactNode } from "react";

export type TagTone = "ornament" | "muted" | "fear";

const toneClasses: Record<TagTone, string> = {
  ornament: "border border-ornament text-ornament",
  muted: "bg-surface-alt text-ink-muted",
  fear: "bg-fear font-semibold text-surface-raised",
};

export interface TagProps {
  children: ReactNode;
  tone?: TagTone | undefined;
  isUppercase?: boolean | undefined;
  className?: string | undefined;
}

/** A short, non-interactive label: a kind, a state, a badge. */
export function Tag({
  children,
  tone = "ornament",
  isUppercase = false,
  className,
}: TagProps) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2 py-0.5 text-sm font-medium",
        toneClasses[tone],
        isUppercase && "uppercase",
        className
      )}
    >
      {children}
    </span>
  );
}
