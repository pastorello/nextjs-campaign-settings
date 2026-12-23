import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import SearchResultGroup from "./SearchResultGroup";

const meta = {
  component: SearchResultGroup,
  args: {
    domain: "spells",
    heading: "Incantesimi",
    term: "corvo",
    group: {
      total: 2,
      items: [
        { id: 1, name: "Richiamo del corvo" },
        { id: 2, name: "Ala di corvo" },
      ],
    },
  },
} satisfies Meta<typeof SearchResultGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent("2");
    await expect(canvas.getAllByRole("listitem")).toHaveLength(2);
    await expect(canvas.queryByRole("link", { name: /14/ })).toBeNull();
  },
};

/** More matches than shown: the group links to the full list. */
export const Capped: Story = {
  args: {
    group: { total: 14, items: [{ id: 1, name: "Richiamo del corvo" }] },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: /14/ })).toBeVisible();
  },
};

/** A full page of matches: there may be more than were counted (TD-183). */
export const MoreThanAPage: Story = {
  args: {
    group: {
      total: 30,
      hasMore: true,
      items: [{ id: 1, name: "Richiamo del corvo" }],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent("30+");
    await expect(canvas.getByRole("link", { name: /30\+/ })).toBeVisible();
  },
};

/** An empty group renders nothing. */
export const Empty: Story = {
  args: { group: { total: 0, items: [] } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("heading")).toBeNull();
  },
};
