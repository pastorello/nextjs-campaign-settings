import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import Tag from "./Tag";

/**
 * A gilt chip for a short label: a level, a faction, a place (SPEC-035 §5.4).
 * Use it for a value that is a name, not for a sentence.
 */
const meta = {
  component: Tag,
  args: { children: "Ordine del Sigillo Spento" },
} satisfies Meta<typeof Tag>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Ordine del Sigillo Spento")).toBeVisible();
  },
};

export const Level: Story = { args: { children: "3" } };

export const Row: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Tag>Ordine del Sigillo Spento</Tag>
      <Tag>Varnhal</Tag>
      <Tag>Devota di Ysmera</Tag>
    </div>
  ),
};
