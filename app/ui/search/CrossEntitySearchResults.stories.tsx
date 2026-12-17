import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { searchResult } from "@/.storybook/fixtures/search";
import CrossEntitySearchResults from "./CrossEntitySearchResults";

/** The search page's results, grouped by domain in the spec's fixed order. */
const meta = {
  component: CrossEntitySearchResults,
  args: { term: "corvo", results: searchResult() },
} satisfies Meta<typeof CrossEntitySearchResults>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Grouped: Story = {
  args: {
    results: searchResult({
      spells: [
        {
          id: 3,
          name: "Richiamo del corvo",
          excerpt:
            "Un corvo d'ombra risponde al richiamo e porta un messaggio di poche parole a una creatura che l'incantatore conosce…",
        },
      ],
      npc: [
        { id: 4, name: "Mirela la Cartografa" },
        { id: 5, name: "Aldric Valmonte" },
      ],
      places: [{ id: 9, name: "Taverna del Corvo" }],
    }),
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Taverna del Corvo" })
    ).toBeVisible();
    await expect(canvas.getAllByRole("heading", { level: 2 })).toHaveLength(3);
    // SPEC-038 T3: an excerpt where there is a description, none otherwise.
    await expect(canvas.getAllByTestId("search-result-excerpt")).toHaveLength(
      1
    );
  },
};

/** More matches than the cap shows: the group links to the full list. */
export const CappedGroup: Story = {
  args: {
    results: (() => {
      const result = searchResult({
        spells: [
          { id: 1, name: "Richiamo del corvo" },
          { id: 2, name: "Ala di corvo" },
        ],
      });
      return { ...result, spells: { ...result.spells, total: 14 } };
    })(),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: /14/ })).toBeVisible();
  },
};

/** A record found by one of its other names shows it beside its own (SPEC-041 T4). */
export const FoundByAlias: Story = {
  args: {
    term: "fireball",
    results: searchResult({
      spells: [
        { id: 7, name: "Palla di fuoco", matchedAlias: "Fireball" },
        { id: 8, name: "Fireball minore" },
      ],
    }),
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Palla di fuoco" })
    ).toBeVisible();
    const hints = canvas.getAllByTestId("search-result-alias");
    await expect(hints).toHaveLength(1);
    await expect(hints[0]).toHaveTextContent("Fireball");
  },
};

export const NoMatches: Story = {};

export const NoTerm: Story = { args: { term: "" } };
