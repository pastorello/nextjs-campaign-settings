import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent } from "storybook/test";

import RemovalOutcome from "@/app/lib/definitions/types/RemovalOutcome";
import RemovalDialogActions from "./RemovalDialogActions";

/** Cancel and confirm of the place and landmark removal dialogs. */
const meta = {
  component: RemovalDialogActions,
  args: {
    outcome: null,
    isPending: false,
    labels: {
      cancel: "Annulla",
      confirm: "Elimina definitivamente",
      confirmUnplace: "Rimuovi dalla mappa",
    },
    onCancel: fn(),
    onConfirm: fn(),
  },
} satisfies Meta<typeof RemovalDialogActions>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Nothing picked yet: the confirm waits. */
export const NothingChosen: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Elimina definitivamente" })
    ).toBeDisabled();
  },
};

export const Unplace: Story = {
  args: { outcome: RemovalOutcome.unplace },
  play: async ({ canvas, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Rimuovi dalla mappa" })
    );
    await expect(args.onConfirm).toHaveBeenCalled();
  },
};

export const Delete: Story = { args: { outcome: RemovalOutcome.delete } };

export const Pending: Story = {
  args: { outcome: RemovalOutcome.delete, isPending: true },
};
