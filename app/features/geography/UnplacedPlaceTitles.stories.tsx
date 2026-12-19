import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import UnplacedPlaceTitles from "./UnplacedPlaceTitles";

/** The pool's places that belong on the map in view. */
const meta = {
  component: UnplacedPlaceTitles,
  decorators: [
    (Story) => (
      <div className="w-72 bg-surface-raised p-2">
        <Story />
      </div>
    ),
  ],
  args: { titles: ["Rovine di Kesh", "Pozzo di Mora"] },
} satisfies Meta<typeof UnplacedPlaceTitles>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("listitem")).toHaveLength(2);
  },
};

/** Nothing waits in the pool: the section is left out. */
export const None: Story = {
  args: { titles: [] },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("heading")).toBeNull();
  },
};
