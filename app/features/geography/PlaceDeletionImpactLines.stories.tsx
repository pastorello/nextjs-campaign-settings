import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import PlaceDeletionImpactLines from "./PlaceDeletionImpactLines";

/** What deleting a place moves and detaches (SPEC-010). */
const meta = {
  component: PlaceDeletionImpactLines,
  args: {
    impact: { placeCount: 3, npcCount: 2, deityCount: 1 },
    parentTitle: "Valleferro",
  },
} satisfies Meta<typeof PlaceDeletionImpactLines>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Valleferro/)).toBeInTheDocument();
  },
};

export const NoImpact: Story = {
  args: { impact: { placeCount: 0, npcCount: 0, deityCount: 0 } },
};
