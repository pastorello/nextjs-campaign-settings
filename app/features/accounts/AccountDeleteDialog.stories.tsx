import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import AccountDeleteDialog from "./AccountDeleteDialog";
import { player } from "./accountStoryFixtures";

const meta = {
  component: AccountDeleteDialog,
  args: { account: player, onClose: fn() },
} satisfies Meta<typeof AccountDeleteDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, userEvent }) => {
    await expect(
      await screen.findByRole("heading", { name: "Eliminare Tobia Ferri?" })
    ).toBeVisible();
    await expect(
      screen.getByRole("button", { name: "Elimina l'account" })
    ).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Annulla" }));
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};
