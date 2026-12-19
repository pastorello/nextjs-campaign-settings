import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { helios, heliosPlacement } from "@/.storybook/fixtures/deities";
import DeityCardDetails from "./DeityCardDetails";

const meta = {
  component: DeityCardDetails,
  args: { deity: helios, placement: heliosPlacement },
} satisfies Meta<typeof DeityCardDetails>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Placed: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Paradiso, Cieli/)).toBeVisible();
  },
};

export const Unplaced: Story = {
  args: { placement: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Sconosciuta/)).toBeVisible();
  },
};
