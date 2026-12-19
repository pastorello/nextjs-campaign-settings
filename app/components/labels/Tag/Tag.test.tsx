import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Tag } from ".";

describe("Tag", () => {
  it("is plain text, not a control", () => {
    render(<Tag>Combattimento</Tag>);

    const tag = screen.getByText("Combattimento");
    expect(tag.tagName).toBe("SPAN");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("draws each tone differently", () => {
    const { rerender } = render(<Tag>Paura</Tag>);
    const ornament = screen.getByText("Paura").className;

    rerender(<Tag tone="fear">Paura</Tag>);

    expect(screen.getByText("Paura").className).not.toBe(ornament);
  });
});
