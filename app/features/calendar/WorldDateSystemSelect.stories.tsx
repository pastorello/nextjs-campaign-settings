import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { human, systems } from "@/.storybook/fixtures/calendar";
import WorldDateSystemSelect from "./WorldDateSystemSelect";

/** The date system a world date is typed in. */
const meta = {
  component: WorldDateSystemSelect,
  args: { systems, systemId: human.id, isWide: true, onChange: fn() },
} satisfies Meta<typeof WorldDateSystemSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(human.name)).toBeVisible();
  },
};
