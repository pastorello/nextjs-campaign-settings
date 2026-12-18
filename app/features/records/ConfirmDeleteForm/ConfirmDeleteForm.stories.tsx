import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { ConfirmDeleteForm } from ".";

const meta = {
  component: ConfirmDeleteForm,
  args: { onCancel: fn(), onConfirm: fn() },
} satisfies Meta<typeof ConfirmDeleteForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Elimina" }));
    await expect(args.onConfirm).toHaveBeenCalled();
  },
};

export const Deleting: Story = { args: { isPending: true } };
