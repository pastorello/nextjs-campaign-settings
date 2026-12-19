import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import GridScale from "@/app/lib/definitions/enums/geography/GridScale";
import GridScaleSelect from "./GridScaleSelect";

const meta = {
  component: GridScaleSelect,
  args: { value: Object.values(GridScale)[0] as GridScale, onChange: fn() },
} satisfies Meta<typeof GridScaleSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InLadderOrder: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("option")).toHaveLength(4);
  },
};
