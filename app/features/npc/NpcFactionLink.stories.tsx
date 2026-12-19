import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { factionOptions } from "@/.storybook/fixtures/npcs";
import NpcFactionLink from "./NpcFactionLink";

const meta = {
  component: NpcFactionLink,
  args: { factionId: 1, optionBundle: factionOptions },
} satisfies Meta<typeof NpcFactionLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Gilda dei Cartografi" })
    ).toBeVisible();
  },
};

/** No faction: an em dash, not a link to nowhere. */
export const NoFaction: Story = {
  args: { factionId: null },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("link")).toBeNull();
    await expect(canvas.getByText("—")).toBeVisible();
  },
};
