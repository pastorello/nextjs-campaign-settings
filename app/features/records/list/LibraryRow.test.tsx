import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import PageType from "@/app/lib/definitions/types/PageType";
import PinsProvider from "@/app/features/pins/PinsProvider";
import LibraryRow from "./LibraryRow";

// The toggle's Server Actions reach the database: stubbed, since this suite
// only checks where the row places the toggle.
vi.mock("@/app/lib/data/pins/pinRecord", () => ({ default: vi.fn() }));
vi.mock("@/app/lib/data/pins/unpinRecord", () => ({ default: vi.fn() }));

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

  describe("the pin toggle (SPEC-040 T3)", () => {
    const row = (
      <LibraryRow name="Palla di fuoco" pin={{ domain: PageType.Spell, id: 7 }}>
        <p>Una sfera di fuoco.</p>
      </LibraryRow>
    );

    it("draws it outside the row's button, beside a separate chevron, on a DM's list", () => {
      render(
        <PinsProvider system="dnd5e" keys={["spells:7"]} isFull={false}>
          {row}
        </PinsProvider>
      );

      const toggle = screen.getByTestId("pin-toggle");
      expect(toggle).toHaveAttribute("aria-pressed", "true");
      expect(toggle.parentElement?.closest("button")).toBeNull();
      fireEvent.click(screen.getByLabelText("common.card.toggleDetails"));
      expect(screen.getByText("Una sfera di fuoco.")).toBeInTheDocument();
    });

    it("draws none without a PinsProvider — a player's list", () => {
      render(row);

      expect(screen.queryByTestId("pin-toggle")).not.toBeInTheDocument();
      expect(
        screen.queryByLabelText("common.card.toggleDetails")
      ).not.toBeInTheDocument();
    });
  });
});

describe("LibraryRow: other names (SPEC-041 T5)", () => {
  it("draws the aliases as the expanded card's first line", () => {
    render(
      <LibraryRow name="Palla di fuoco" aliases={"Fireball\nBoule de feu"}>
        <p>Una sfera di fuoco.</p>
      </LibraryRow>
    );
    expect(screen.queryByTestId("also-known-as")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button"));

    expect(screen.getByTestId("also-known-as")).toBeInTheDocument();
  });

  it("draws no line for a record without aliases", () => {
    render(
      <LibraryRow name="Palla di fuoco" aliases={null}>
        <p>Una sfera di fuoco.</p>
      </LibraryRow>
    );
    fireEvent.click(screen.getByRole("button"));

    expect(screen.getByText("Una sfera di fuoco.")).toBeInTheDocument();
    expect(screen.queryByTestId("also-known-as")).not.toBeInTheDocument();
  });
});
