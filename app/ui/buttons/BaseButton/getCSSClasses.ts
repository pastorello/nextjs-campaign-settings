import ButtonSize from "./ButtonSize";
import ButtonVariant from "./ButtonVariant";
import ButtonState from "./ButtonState";

const getCSSClasses = (
  variant: ButtonVariant,
  size: ButtonSize,
  buttonState: ButtonState = ButtonState.Default
) => {
  // An explicit focus ring, replacing the browser default (TD-15).
  //
  // Measured rather than assumed, and the first measurement was wrong: reading
  // the computed style after a programmatic `.focus()` reports
  // `outline-style: none`, because programmatic focus does not match
  // `:focus-visible`. Tabbing there with a real keypress shows the browser's
  // own `outline: auto 1px` — so this is not a missing indicator, it is a thin
  // one that varies by browser and reads poorly on the app's dark surfaces.
  // 2px at an offset, in a fixed colour, is legible on both.
  // SPEC-035 §5.4: every colour is a semantic token (ADR-0022). Cinzel for
  // the label; the focus ring is `focus`, distinct from both reds.
  const baseClasses =
    "flex rounded-md border font-display font-bold tracking-wide " +
    "disabled:border-rule disabled:bg-surface-alt disabled:text-ink-muted disabled:cursor-not-allowed " +
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

  const colorRules = {
    // Filled rubric red: the page's one main action.
    primary: {
      base: "border-accent bg-accent text-on-accent hover:border-accent-strong hover:bg-accent-strong active:bg-accent-strong",
      selected: "border-accent-strong bg-accent-strong",
    },
    // Rubric outline: a second action beside a primary one.
    secondary: {
      base: "border-accent bg-surface-raised text-accent hover:bg-accent hover:text-on-accent active:bg-accent-strong active:text-on-accent",
      selected: "bg-accent text-on-accent",
    },
    // Destructive, never filled at rest (SPEC-035 §5.1): told apart from
    // `primary` by form as well as by its lighter red.
    danger: {
      base: "border-danger bg-surface-raised text-danger hover:bg-danger hover:text-on-accent active:bg-danger-strong active:text-on-accent",
      selected: "bg-danger text-on-accent",
    },
    // Ink outline: a quiet control (toolbar, pagination, toggles).
    neutral: {
      base: "border-rule-strong bg-surface-raised text-ink hover:border-accent hover:text-accent active:text-accent-strong",
      selected: "border-accent text-accent",
    },
    // No border at rest, rubric text: "Annulla" beside a form's primary
    // action (SPEC-037 §5.5).
    ghost: {
      base: "border-transparent bg-transparent text-accent hover:bg-surface-sunken hover:text-accent-strong active:text-accent-strong",
      selected: "bg-surface-sunken text-accent-strong",
    },
    ghostDanger: {
      base: "border-rule-strong bg-surface-raised text-ink hover:border-danger hover:bg-danger hover:text-on-accent active:bg-danger-strong active:text-on-accent",
      selected: "bg-danger-strong text-on-accent",
    },
  };

  const sizeRules = {
    small: { sizeClasses: "h-[32px]", styleClasses: "px-1 py-px text-sm" },
    medium: { sizeClasses: "h-[40px]", styleClasses: "px-4 py-[2px] text-sm" },
    large: { sizeClasses: "h-[40px]", styleClasses: "px-4 py-[2px] text-sm" },
    squaredSmall: {
      sizeClasses: "h-[40px] flex-col",
      styleClasses: "px-[2px] py-[2px] text-sm",
    },
  };

  const selectedSizeClasses = Object.hasOwn(sizeRules, size)
    ? sizeRules[size]
    : sizeRules.medium;

  const selectedColorScheme = Object.hasOwn(colorRules, variant)
    ? colorRules[variant]
    : colorRules.primary;

  // The disabled look comes from the `disabled:` variants in `baseClasses`
  // (applied by the `disabled` attribute), so ButtonState.Disabled adds no
  // extra classes here — the component sets the attribute instead.
  const stateRules = {
    [ButtonState.Default]: "",
    [ButtonState.Active]: selectedColorScheme.selected,
    [ButtonState.Loading]: "cursor-wait",
    [ButtonState.Disabled]: "",
  };

  const stateClasses = Object.hasOwn(stateRules, buttonState)
    ? stateRules[buttonState]
    : "";

  const base = `${baseClasses} ${selectedSizeClasses.styleClasses} ${selectedColorScheme.base}`;

  return {
    sizeClasses: selectedSizeClasses.sizeClasses,
    base,
    stateClasses,
  };
};

export default getCSSClasses;
