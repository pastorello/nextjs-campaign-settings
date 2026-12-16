import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import LibraryRow from "./LibraryRow";

// vitest.setup.ts's next-intl mock returns each key as its own text.

describe("LibraryRow (SPEC-038 T3)", () => {
  it("draws the placeholder, the name, the subtitle and the metadata, collapsed", () => {
    render(
      <LibraryRow name="Palla di fuoco" subtitle="3° livello" meta="1 azione">
        <p>Una sfera di fuoco.</p>
      </LibraryRow>
    );

    expect(
      screen.getByRole("heading", { name: "Palla di fuoco" })
    ).toBeInTheDocument();
    expect(screen.getByText("3° livello")).toBeInTheDocument();
    expect(screen.getByText("1 azione")).toBeInTheDocument();
    expect(
      screen.getByTestId("record-thumbnail-placeholder")
    ).toBeInTheDocument();
    expect(screen.queryByText("Una sfera di fuoco.")).not.toBeInTheDocument();
  });

  it("expands the card from the row's button", () => {
    render(
      <LibraryRow name="Palla di fuoco">
        <p>Una sfera di fuoco.</p>
      </LibraryRow>
    );

    fireEvent.click(screen.getByRole("button"));

    expect(screen.getByText("Una sfera di fuoco.")).toBeInTheDocument();
  });

  it("draws its own controls outside the button, with a separate chevron", () => {
    render(
      <LibraryRow name="Aldric" actions={<a href="#gilda">Gilda</a>}>
        <p>Dettagli</p>
      </LibraryRow>
    );

    const link = screen.getByRole("link", { name: "Gilda" });
    expect(link.closest("button")).toBeNull();
    fireEvent.click(screen.getByLabelText("common.card.toggleDetails"));
    expect(screen.getByText("Dettagli")).toBeInTheDocument();
  });

  it("puts a domain's own leading mark in the image slot", () => {
    render(
      <LibraryRow name="Luce" leading={() => <span>0</span>}>
        <p />
      </LibraryRow>
    );

    expect(screen.getByText("0")).toBeInTheDocument();
    expect(
      screen.queryByTestId("record-thumbnail-placeholder")
    ).not.toBeInTheDocument();
  });
});
