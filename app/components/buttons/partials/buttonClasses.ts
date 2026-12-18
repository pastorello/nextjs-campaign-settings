import clsx from "clsx";

export type ButtonVariant =
  "primary" | "secondary" | "danger" | "neutral" | "ghost" | "ghostDanger";

export type ButtonSize = "md" | "lg" | "icon";

export interface ButtonLook {
  variant?: ButtonVariant | undefined;
  size?: ButtonSize | undefined;
  isFullWidth?: boolean | undefined;
}

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-md border font-display text-sm font-bold tracking-wide " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
  "disabled:cursor-not-allowed disabled:border-rule disabled:bg-surface-alt disabled:text-ink-muted aria-busy:cursor-wait";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "border-accent bg-accent text-on-accent hover:border-accent-strong hover:bg-accent-strong active:bg-accent-strong aria-pressed:border-accent-strong aria-pressed:bg-accent-strong",
  secondary:
    "border-accent bg-surface-raised text-accent hover:bg-accent hover:text-on-accent active:bg-accent-strong active:text-on-accent aria-pressed:bg-accent aria-pressed:text-on-accent",
  danger:
    "border-danger bg-surface-raised text-danger hover:bg-danger hover:text-on-accent active:bg-danger-strong active:text-on-accent aria-pressed:bg-danger aria-pressed:text-on-accent",
  neutral:
    "border-rule-strong bg-surface-raised text-ink hover:border-accent hover:text-accent active:text-accent-strong aria-pressed:border-accent aria-pressed:text-accent",
  ghost:
    "border-transparent bg-transparent text-accent hover:bg-surface-sunken hover:text-accent-strong active:text-accent-strong aria-pressed:bg-surface-sunken aria-pressed:text-accent-strong",
  ghostDanger:
    "border-rule-strong bg-surface-raised text-ink hover:border-danger hover:bg-danger hover:text-on-accent active:bg-danger-strong active:text-on-accent aria-pressed:bg-danger-strong aria-pressed:text-on-accent",
};

const SIZES: Record<ButtonSize, string> = {
  md: "min-h-11 px-4",
  lg: "min-h-14 px-4",
  icon: "size-11",
};

/** The classes shared by `Button`, `ButtonLink` and `DownloadLink`. */
export function buttonClasses({
  variant = "primary",
  size = "md",
  isFullWidth = false,
}: ButtonLook): string {
  return clsx(BASE, VARIANTS[variant], SIZES[size], isFullWidth && "w-full");
}
