import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ButtonLink } from ".";

describe("ButtonLink", () => {
  it("is a link, with the button look", () => {
    render(<ButtonLink href="/spells/new">New spell</ButtonLink>);
    const link = screen.getByRole("link", { name: "New spell" });
    expect(link).toHaveAttribute("href", "/spells/new");
    expect(link).toHaveClass("min-h-11");
  });

  it("D5: carries no aria-pressed", () => {
    render(<ButtonLink href="/spells">Spells</ButtonLink>);
    expect(screen.getByRole("link")).not.toHaveAttribute("aria-pressed");
  });
});
