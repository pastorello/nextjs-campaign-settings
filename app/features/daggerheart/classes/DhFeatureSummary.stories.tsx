import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { wardenFeatures } from "@/.storybook/fixtures/daggerheart";
import DhFeatureSummary from "./DhFeatureSummary";

const meta = {
  component: DhFeatureSummary,
  args: { feature: wardenFeatures[0]! },
} satisfies Meta<typeof DhFeatureSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(wardenFeatures[0]!.name)).toBeVisible();
  },
};
