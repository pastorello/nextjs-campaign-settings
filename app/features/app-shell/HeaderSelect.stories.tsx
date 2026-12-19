import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, userEvent } from "storybook/test";

import HeaderSelect from "./HeaderSelect";

/**
 * A header select: styled on a desktop, native on a phone (the DM's
 * choice, 2026-12-16).
 */
const meta = {
  component: HeaderSelect,
  decorators: [
    (Story) => (
      <div className="w-44 bg-accent p-2">
        <Story />
      </div>
    ),
  ],
  args: {
    label: "Sistema di gioco",
    value: "dnd5e",
    options: [
      { value: "dnd5e", label: "D&D 5e" },
      { value: "daggerheart", label: "Daggerheart" },
    ],
    onChange: fn(),
    tone: "band",
    isNative: false,
  },
} satisfies Meta<typeof HeaderSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = {
  play: async ({ canvas, args }) => {
    const button = canvas.getByRole("button", { name: /Sistema di gioco/ });
    await expect(button).toHaveTextContent("D&D 5e");
    await userEvent.click(button);
    await userEvent.click(
      await screen.findByRole("option", { name: "Daggerheart" })
    );
    await expect(args.onChange).toHaveBeenCalledWith("daggerheart");
  },
};

export const Phone: Story = {
  args: { isNative: true, tone: "panel" },
  decorators: [
    (Story) => (
      <div className="w-72 bg-surface p-2">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("combobox", { name: "Sistema di gioco" })
    ).toHaveValue("dnd5e");
  },
};
