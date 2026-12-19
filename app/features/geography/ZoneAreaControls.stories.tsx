import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent } from "storybook/test";

import ZoneAreaControls from "./ZoneAreaControls";

/** The two ways into editing a place's area, from its edit panel. */
const meta = {
  component: ZoneAreaControls,
  args: {
    hasFootprint: true,
    isSaving: false,
    onEditOutline: fn(),
    onRedraw: fn(),
  },
} satisfies Meta<typeof ZoneAreaControls>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Area: Story = {
  play: async ({ canvas, args }) => {
    const buttons = canvas.getAllByRole("button");
    await userEvent.click(buttons[1]!);
    await expect(args.onRedraw).toHaveBeenCalled();
  },
};

/** A point-placed place: nothing to redraw, and the panel says so. */
export const Point: Story = {
  args: { hasFootprint: false },
  play: async ({ canvas }) => {
    for (const button of canvas.getAllByRole("button")) {
      await expect(button).toBeDisabled();
    }
  },
};
