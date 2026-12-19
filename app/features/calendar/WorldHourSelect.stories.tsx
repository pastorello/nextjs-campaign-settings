import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import WorldHourSelect from "./WorldHourSelect";

/** A world date's optional hour. */
const meta = {
  component: WorldHourSelect,
  args: { hour: null, onChange: fn() },
} satisfies Meta<typeof WorldHourSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NoHour: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Nessuna ora")).toBeVisible();
  },
};
