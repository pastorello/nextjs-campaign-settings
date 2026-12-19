import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent } from "storybook/test";

import { MoveButtons } from ".";

const meta = {
  component: MoveButtons,
  args: {
    moveUpLabel: "Sposta su Goblin",
    moveDownLabel: "Sposta giù Goblin",
    isFirst: false,
    isLast: false,
    onMove: fn(),
  },
  decorators: [
    (Story) => (
      <div className="flex gap-1">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MoveButtons>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Middle: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Sposta su Goblin" })
    );
    await expect(args.onMove).toHaveBeenLastCalledWith(-1);
    await userEvent.click(
      canvas.getByRole("button", { name: "Sposta giù Goblin" })
    );
    await expect(args.onMove).toHaveBeenLastCalledWith(1);
  },
};

export const First: Story = {
  args: { isFirst: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Sposta su Goblin" })
    ).toBeDisabled();
  },
};

export const Last: Story = {
  args: { isLast: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Sposta giù Goblin" })
    ).toBeDisabled();
  },
};
