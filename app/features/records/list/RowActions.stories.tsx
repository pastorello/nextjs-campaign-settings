import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent } from "storybook/test";

import { Button } from "@/app/components/buttons/Button";
import RowActions from "./RowActions";

const meta = {
  component: RowActions,
  args: { onEdit: fn(), onDelete: fn() },
} satisfies Meta<typeof RowActions>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EditAndDelete: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Modifica" }));
    await expect(args.onEdit).toHaveBeenCalledOnce();
    await userEvent.click(canvas.getByRole("button", { name: "Elimina" }));
    await expect(args.onDelete).toHaveBeenCalledOnce();
  },
};

export const Ordered: Story = {
  args: {
    move: {
      moveUpLabel: "Sposta su Goblin",
      moveDownLabel: "Sposta giù Goblin",
      isFirst: true,
      isLast: false,
      onMove: fn(),
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Sposta su Goblin" })
    ).toBeDisabled();
  },
};

export const WithExtraButton: Story = {
  args: { children: <Button variant="secondary">Leggi</Button> },
};
