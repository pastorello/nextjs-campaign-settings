import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { ListPage } from "./ListPage";

/** The shell of a public list page: title, search, count, reset, pagination. */
const meta = {
  component: ListPage,
  args: {
    title: "Incantesimi",
    searchPlaceholder: "Cerca un incantesimo",
    itemCount: { total: 24, filtered: 12, totalPages: 3, filteredPages: 2 },
    itemNamePlural: "incantesimi",
    itemNameSingular: "incantesimo",
    emptyTitle: "Nessun incantesimo, per ora",
    emptyDescription:
      "Gli incantesimi del tuo mondo: livello, scuola, classi che li conoscono e cosa fanno.",
    children: <p className="mt-4">Le schede dei risultati.</p>,
  },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof ListPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("status")).toHaveTextContent("12");
  },
};

export const WithNewItem: Story = { args: { newItemRoute: "/spells" } };

export const SingleResult: Story = {
  args: {
    itemCount: { total: 24, filtered: 1, totalPages: 3, filteredPages: 1 },
  },
};

/** SPEC-037 §5.6: a section that holds nothing — its own title and line. */
export const Empty: Story = {
  args: {
    itemCount: { total: 0, filtered: 0, totalPages: 0, filteredPages: 0 },
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", {
        level: 2,
        name: "Nessun incantesimo, per ora",
      })
    ).toBeVisible();
    await expect(canvas.queryByText("Le schede dei risultati.")).toBeNull();
  },
};

/** Only the filters emptied it: the library stays, then "Azzera filtri". */
export const FilteredToNothing: Story = {
  args: {
    itemCount: { total: 24, filtered: 0, totalPages: 3, filteredPages: 0 },
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", { level: 2, name: "Nessun risultato" })
    ).toBeVisible();
    await expect(
      canvas.getAllByRole("button", { name: "Azzera filtri" })
    ).toHaveLength(2);
  },
};
