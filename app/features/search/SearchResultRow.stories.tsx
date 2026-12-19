import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import PinsProvider from "@/app/features/pins/PinsProvider";
import SearchResultRow from "./SearchResultRow";

const meta = {
  component: SearchResultRow,
  args: {
    domain: "npc",
    item: { id: 4, name: "Mirela la Cartografa" },
    heading: "PNG",
    href: "/it/dashboard/dnd5e/npc/4",
  },
  decorators: [
    (Story) => (
      <ul>
        <Story />
      </ul>
    ),
  ],
} satisfies Meta<typeof SearchResultRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Mirela la Cartografa" })
    ).toBeVisible();
    await expect(canvas.queryByTestId("pin-toggle")).toBeNull();
  },
};

export const WithAliasAndExcerpt: Story = {
  args: {
    domain: "spells",
    heading: "Incantesimi",
    item: {
      id: 7,
      name: "Palla di fuoco",
      matchedAlias: "Fireball",
      excerpt: "Una sfera di fiamme esplode nel punto scelto…",
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("search-result-alias")).toHaveTextContent(
      "Fireball"
    );
    await expect(canvas.getByTestId("search-result-excerpt")).toBeVisible();
  },
};

/** A DM sees the pin toggle on a pinnable domain's result. */
export const PinnableForADm: Story = {
  decorators: [
    (Story) => (
      <PinsProvider system="dnd5e" keys={[]} isFull={false}>
        <Story />
      </PinsProvider>
    ),
  ],
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("pin-toggle")).toBeVisible();
  },
};
