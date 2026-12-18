import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { Checkbox } from ".";

const meta = {
  component: Checkbox,
  args: { label: "Rituale", onChange: fn() },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unchecked: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByText("Rituale"));
    await expect(args.onChange).toHaveBeenLastCalledWith(true);
  },
};

export const ByKeyboard: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByRole("checkbox")).toHaveFocus();
    await userEvent.keyboard(" ");
    await expect(args.onChange).toHaveBeenLastCalledWith(true);
  },
};

export const Checked: Story = {
  args: { defaultChecked: true },
};

export const Disabled: Story = {
  args: { defaultChecked: true, disabled: true },
};

export const WithHintAndError: Story = {
  args: { hint: "Si lancia in dieci minuti", error: "Obbligatorio" },
};

export const LongLabel: Story = {
  args: {
    label:
      "Mostra ai giocatori questa voce del diario quando la sessione è conclusa",
  },
};
