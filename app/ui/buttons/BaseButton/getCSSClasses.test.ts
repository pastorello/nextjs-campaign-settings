import { describe, expect, it } from "vitest";

import getCSSClasses from "./getCSSClasses";
import ButtonVariant from "./ButtonVariant";
import ButtonSize from "./ButtonSize";
import ButtonState from "./ButtonState";

describe("getCSSClasses", () => {
  it("defaults to the default state (no extra state classes)", () => {
    const { stateClasses } = getCSSClasses(
      ButtonVariant.primary,
      ButtonSize.medium
    );
    expect(stateClasses).toBe("");
  });

  it("maps ButtonState.Active to each variant's selected look", () => {
    const cases: Array<[ButtonVariant, string]> = [
      [ButtonVariant.primary, "border-accent-strong bg-accent-strong"],
      [ButtonVariant.secondary, "bg-accent text-on-accent"],
      [ButtonVariant.danger, "bg-danger text-on-accent"],
      [ButtonVariant.neutral, "border-accent text-accent"],
      [ButtonVariant.ghostDanger, "bg-danger-strong text-on-accent"],
      [ButtonVariant.ghost, "bg-surface-sunken text-accent-strong"],
    ];

    for (const [variant, expected] of cases) {
      const { stateClasses } = getCSSClasses(
        variant,
        ButtonSize.medium,
        ButtonState.Active
      );
      expect(stateClasses).toBe(expected);
    }
  });

  it("maps ButtonState.Loading to the wait cursor", () => {
    const { stateClasses } = getCSSClasses(
      ButtonVariant.primary,
      ButtonSize.medium,
      ButtonState.Loading
    );
    expect(stateClasses).toBe("cursor-wait");
  });

  it("adds no state classes for Disabled — the disabled look comes from the disabled: variants", () => {
    const { base, stateClasses } = getCSSClasses(
      ButtonVariant.primary,
      ButtonSize.medium,
      ButtonState.Disabled
    );
    expect(stateClasses).toBe("");
    expect(base).toContain("disabled:bg-surface-alt");
    expect(base).toContain("disabled:cursor-not-allowed");
  });

  it("composes base classes from the variant colour and the size style", () => {
    const { base, sizeClasses } = getCSSClasses(
      ButtonVariant.danger,
      ButtonSize.small
    );
    expect(base).toContain("text-danger");
    expect(base).toContain("px-1 py-px text-sm");
    expect(sizeClasses).toBe("h-[32px]");
  });

  it("ghostDanger reads as secondary at rest and only turns danger-coloured on hover", () => {
    const { base } = getCSSClasses(ButtonVariant.ghostDanger, ButtonSize.small);
    expect(base).toContain("bg-surface-raised text-ink");
    expect(base).toContain("hover:bg-danger");
    // Unlike `danger`, the resting text is ink, not the danger colour —
    // only the `hover:`/`active:` classes carry it.
    expect(base).not.toMatch(/(^| )text-danger( |$)/);
  });

  it("falls back to primary / medium for unknown variant or size", () => {
    const { base, sizeClasses } = getCSSClasses(
      "bogus" as ButtonVariant,
      "bogus" as ButtonSize
    );
    expect(base).toContain("bg-accent text-on-accent");
    expect(sizeClasses).toBe("h-[40px]");
  });

  it("ghost has no border or fill at rest (SPEC-037 §5.5)", () => {
    const { base } = getCSSClasses(ButtonVariant.ghost, ButtonSize.medium);
    expect(base).toContain("border-transparent");
    expect(base).toContain("bg-transparent");
  });
});
