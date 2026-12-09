import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import PlaceMapLink from "./PlaceMapLink";

/**
 * The map icon beside a character's location on its card (SPEC-026). Shown on
 * the card's raised parchment, the only surface it sits on.
 */
const meta = {
  component: PlaceMapLink,
  args: { zoneId: 2, placeLabel: "Marca di Brina" },
  decorators: [
    (Story) => (
      <div className="rounded-lg bg-surface-raised p-4 text-ink">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PlaceMapLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Apri «Marca di Brina» sulla mappa" })
    ).toHaveAttribute("href", expect.stringContaining("/geography?place=2"));
  },
};
