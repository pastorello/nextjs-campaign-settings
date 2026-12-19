import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import AccountPasswordDialog from "./AccountPasswordDialog";
import { player } from "./accountStoryFixtures";

const meta = {
  component: AccountPasswordDialog,
  args: { account: player, onClose: fn() },
} satisfies Meta<typeof AccountPasswordDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, userEvent }) => {
    await expect(
      await screen.findByRole("heading", {
        name: "Nuova password per Tobia Ferri",
      })
    ).toBeVisible();
    await expect(screen.getByRole("button", { name: "Salva" })).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Annulla" }));
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};
