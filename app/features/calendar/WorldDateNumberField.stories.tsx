import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import WorldDateNumberField from "./WorldDateNumberField";

/** A world date's year or day, with its error under it. */
const meta = {
  component: WorldDateNumberField,
  args: {
    id: "story-day",
    label: "Giorno",
    value: "12",
    min: 1,
    max: 31,
    error: undefined,
    onChange: fn(),
  },
} satisfies Meta<typeof WorldDateNumberField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Typing: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(
      canvas.getByRole("spinbutton", { name: "Giorno" }),
      "3"
    );
    await expect(args.onChange).toHaveBeenCalledWith("123");
  },
};

export const Invalid: Story = {
  args: { error: { key: "invalid" } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("spinbutton", { name: "Giorno" })
    ).toHaveAttribute("aria-invalid", "true");
  },
};
