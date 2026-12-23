import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import DescriptionItem from ".";

/**
 * One label–value pair on a card; the value is a `PageMeta.getDatum` output.
 * Rendered on the card surface it lives on (`SpellCard`, `DeityCard`), so the
 * axe gate measures the colours the app actually shows (TD-157).
 */
const meta = {
  component: DescriptionItem,
  args: { label: "Livello", value: "2" },
  decorators: [
    (Story) => (
      <div className="rounded-lg bg-surface-raised p-4 text-sm text-ink">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DescriptionItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Text: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Livello:")).toBeVisible();
    await expect(canvas.getByText("2")).toBeVisible();
  },
};

export const RichValue: Story = {
  args: {
    label: "Componenti",
    value: (
      <span>
        V, S, M <em>(una piuma di corvo)</em>
      </span>
    ),
  },
};
