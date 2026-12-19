import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import AccountEditDialog from "./AccountEditDialog";
import { player } from "./accountStoryFixtures";

const meta = {
  component: AccountEditDialog,
  args: { account: player, onClose: fn() },
} satisfies Meta<typeof AccountEditDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, userEvent }) => {
    await expect(
      await screen.findByRole("heading", { name: "Modifica Tobia Ferri" })
    ).toBeVisible();
    await expect(screen.getByRole("button", { name: "Salva" })).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Annulla" }));
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};
