import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Eyebrow } from ".";

describe("Eyebrow", () => {
  it("is a paragraph by default", () => {
    render(<Eyebrow>Prossima sessione</Eyebrow>);

    expect(screen.getByText("Prossima sessione").tagName).toBe("P");
  });

  it("renders as the element it is given", () => {
    render(<Eyebrow as="h2">Giocatori</Eyebrow>);

    expect(
      screen.getByRole("heading", { level: 2, name: "Giocatori" })
    ).toBeInTheDocument();
  });
});
