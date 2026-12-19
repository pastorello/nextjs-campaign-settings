import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent } from "storybook/test";

import { adventure } from "@/.storybook/fixtures/campaigns";
import AdventureLadderRow from "./AdventureLadderRow";

const meta = {
  component: AdventureLadderRow,
  args: {
    adventure,
    progress: { total: 4, awarded: 1 },
    move: { isFirst: true, isLast: false, onMove: fn() },
    onCopy: fn(),
    onDelete: fn(),
  },
  decorators: [
    (Story) => (
      <table>
        <tbody>
          <Story />
        </tbody>
      </table>
    ),
  ],
} satisfies Meta<typeof AdventureLadderRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const First: Story = {
  play: async ({ args, canvas }) => {
    await expect(
      canvas.getByRole("link", { name: adventure.title })
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Elimina" }));
    await expect(args.onDelete).toHaveBeenCalledOnce();
  },
};

export const NoScenes: Story = {
  args: {
    progress: undefined,
    move: { isFirst: false, isLast: true, onMove: fn() },
  },
};
