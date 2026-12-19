import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import QuickReferenceButton from "./QuickReferenceButton";

const meta = {
  component: QuickReferenceButton,
  args: { count: 3, isOpen: false, onOpen: fn() },
  decorators: [
    (Story) => (
      <div className="bg-accent p-2">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof QuickReferenceButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const button = canvas.getByRole("button", {
      name: "Riferimento rapido, 3 elementi fissati",
    });
    await userEvent.click(button);
    await expect(args.onOpen).toHaveBeenCalledOnce();
  },
};

export const Empty: Story = {
  args: { count: 0 },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Riferimento rapido" })
    ).toBeVisible();
  },
};
