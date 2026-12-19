import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, within } from "storybook/test";

import ConfirmDeleteDialog from "./ConfirmDeleteDialog";

/** The confirm dialog an inline list deletes through. */
const meta = {
  component: ConfirmDeleteDialog,
  args: {
    name: "Marcia sul valico",
    isPending: false,
    onCancel: fn(),
    onConfirm: fn(),
  },
} satisfies Meta<typeof ConfirmDeleteDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Confirm: Story = {
  play: async ({ args, userEvent }) => {
    const dialog = await screen.findByRole("dialog");
    await expect(dialog).toHaveTextContent("Marcia sul valico");
    await userEvent.click(
      within(dialog).getByRole("button", { name: /elimina/i })
    );
    await expect(args.onConfirm).toHaveBeenCalledOnce();
  },
};

export const Cancel: Story = {
  play: async ({ args, userEvent }) => {
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Annulla" })
    );
    await expect(args.onCancel).toHaveBeenCalled();
  },
};
