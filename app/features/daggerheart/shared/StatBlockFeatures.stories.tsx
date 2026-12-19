import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { wraithFeatures } from "@/.storybook/fixtures/daggerheart";
import StatBlockFeatures from "./StatBlockFeatures";

const meta = {
  component: StatBlockFeatures,
  args: { title: "Privilegi", features: wraithFeatures },
} satisfies Meta<typeof StatBlockFeatures>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("listitem")).toHaveLength(
      wraithFeatures.length
    );
  },
};

/** No features: nothing is drawn. */
export const Empty: Story = {
  args: { features: [] },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("Privilegi")).toBeNull();
  },
};
