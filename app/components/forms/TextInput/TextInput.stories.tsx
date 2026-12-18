import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { TextInput } from ".";

const meta = {
  component: TextInput,
  args: { "aria-label": "Nome", onChange: fn() },
} satisfies Meta<typeof TextInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  args: { placeholder: "Nome del luogo" },
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByRole("textbox", { name: "Nome" });
    await userEvent.type(input, "Brina");
    await expect(args.onChange).toHaveBeenLastCalledWith("Brina");
  },
};

export const Disabled: Story = {
  args: { defaultValue: "Aldric", disabled: true },
};

export const Invalid: Story = {
  args: { defaultValue: "", "aria-invalid": true },
};

export const Password: Story = {
  args: { "aria-label": "Password", type: "password" },
};

export const LongText: Story = {
  args: {
    defaultValue:
      "Il Bastione delle Sette Lanterne sulle colline di brina oltre il guado",
  },
};
