import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { human, today } from "@/.storybook/fixtures/calendar";
import WorldDatePreview from "./WorldDatePreview";

/** The date as it forms, announced politely. */
const meta = {
  component: WorldDatePreview,
  args: { universalDay: today, hour: 9, system: human },
} satisfies Meta<typeof WorldDatePreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ADate: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Si legge", { exact: false })).toBeVisible();
  },
};

export const NotYetADate: Story = {
  args: { universalDay: null },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("Si legge", { exact: false })).toBeNull();
  },
};
