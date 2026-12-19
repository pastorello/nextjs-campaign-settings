import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { lanternWraith } from "@/.storybook/fixtures/daggerheart";
import DhAdversaryNumbers from "./DhAdversaryNumbers";

const meta = {
  component: DhAdversaryNumbers,
  args: { adversary: lanternWraith },
} satisfies Meta<typeof DhAdversaryNumbers>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("8/15")).toBeVisible();
  },
};

export const NoThresholds: Story = {
  args: {
    adversary: {
      ...lanternWraith,
      majorThreshold: null,
      severeThreshold: null,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("8/15")).toBeNull();
  },
};
