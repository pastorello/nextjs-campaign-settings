import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { TextArea } from ".";

const meta = {
  component: TextArea,
  args: { "aria-label": "Descrizione", onChange: fn() },
} satisfies Meta<typeof TextArea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  args: { placeholder: "Scrivi qui…" },
  play: async ({ args, canvas, userEvent }) => {
    const box = canvas.getByRole("textbox", { name: "Descrizione" });
    await userEvent.type(box, "Nebbia");
    await expect(args.onChange).toHaveBeenLastCalledWith("Nebbia");
  },
};

export const Tall: Story = {
  args: { isTall: true },
};

export const Disabled: Story = {
  args: { defaultValue: "Una torre in rovina", disabled: true },
};

export const Invalid: Story = {
  args: { defaultValue: "", "aria-invalid": true },
};

export const LongText: Story = {
  args: {
    defaultValue:
      "Il Bastione delle Sette Lanterne domina le colline di brina oltre il guado. ".repeat(
        8
      ),
  },
};
