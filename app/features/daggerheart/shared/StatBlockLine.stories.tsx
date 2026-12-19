import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import StatBlockLine from "./StatBlockLine";

const meta = {
  component: StatBlockLine,
  args: { label: "Impulsi", children: "Nascondere, disorientare" },
} satisfies Meta<typeof StatBlockLine>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Impulsi:")).toBeVisible();
  },
};
