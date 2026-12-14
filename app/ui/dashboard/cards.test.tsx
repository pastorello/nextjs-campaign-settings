import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next-intl/server", () => ({
  getTranslations: () => Promise.resolve((key: string) => key),
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

const fetchCardData = vi.fn<() => unknown>();
vi.mock("@/app/lib/data/fetchCardData", () => ({
  default: () => fetchCardData(),
}));

import CardWrapper, { Card } from "./cards";

describe("CardWrapper (TD-91)", () => {
  it("fetches and renders all six domain counts, including places and factions", async () => {
    fetchCardData.mockResolvedValue({
      numberOfmagicItems: 1,
      numberOfNpc: 2,
      numberOfSpells: 3,
      numberOfDeities: 4,
      numberOfPlaces: 5,
      numberOfFactions: 6,
    });

    render(await CardWrapper({ system: "dnd5e" }));

    expect(screen.getByText("magicItems")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("npc")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("spells")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("deities")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText("places")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("factions")).toBeInTheDocument();
    expect(screen.getByText("6")).toBeInTheDocument();
  });

  // SPEC-021 T1: the overview under Daggerheart renders, without cards that
  // would link to a 5e catalogue's 404 (ADR-0013 rule 4).
  it("leaves the 5e catalogues' cards out under daggerheart", async () => {
    fetchCardData.mockResolvedValue({
      numberOfmagicItems: 1,
      numberOfNpc: 2,
      numberOfSpells: 3,
      numberOfDeities: 4,
      numberOfPlaces: 5,
      numberOfFactions: 6,
    });

    render(await CardWrapper({ system: "daggerheart" }));

    expect(screen.queryByText("magicItems")).not.toBeInTheDocument();
    expect(screen.queryByText("spells")).not.toBeInTheDocument();
    for (const title of ["npc", "deities", "places", "factions"]) {
      expect(screen.getByText(title).closest("a")).toHaveAttribute(
        "href",
        expect.stringMatching(/^\/dashboard\/daggerheart\//)
      );
    }
  });
});

// TD-138: the card titles once skipped from the h1 to h3. Since SPEC-037 T5
// the cards sit under the overview's "Il tuo mondo" h2, so they are h3.
describe("Card (TD-138, SPEC-037 T5)", () => {
  it("renders the card title as an h3, under the section's h2", () => {
    render(<Card title="a title" value={1} type="spells" system="dnd5e" />);

    expect(
      screen.getByRole("heading", { level: 3, name: "a title" })
    ).toBeInTheDocument();
  });
});

describe("Card (TD-92)", () => {
  it.each([
    ["magicitems", "/dashboard/dnd5e/magicitems"],
    ["npc", "/dashboard/dnd5e/npc"],
    ["spells", "/dashboard/dnd5e/spells"],
    ["deities", "/dashboard/dnd5e/deities"],
    ["places", "/dashboard/dnd5e/geography"],
    ["factions", "/dashboard/dnd5e/factions"],
  ] as const)(
    "links the %s card to its domain list page (%s)",
    (type, href) => {
      render(<Card title="a title" value={1} type={type} system="dnd5e" />);

      expect(screen.getByText("a title").closest("a")).toHaveAttribute(
        "href",
        href
      );
    }
  );
});
