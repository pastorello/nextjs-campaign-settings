import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import Card from ".";
import Ornament from "@/app/components/typography/Ornament";

/**
 * A raised parchment panel (SPEC-035 §5.4). Use `Card` for any boxed group of
 * content; use `featured` only for the one card a page is about.
 */
const meta = {
  component: Card,
  args: {
    "aria-label": "Maelis Corvoscuro",
    as: "article",
    children: (
      <div className="flex flex-col gap-3">
        <h2 className="font-display text-2xl font-bold">Maelis Corvoscuro</h2>
        <Ornament />
        <p className="text-ink-muted italic">
          Custodisce le mappe che nessuno ha chiesto di vedere.
        </p>
      </div>
    ),
  },
  decorators: [
    (Story) => (
      <div className="max-w-sm bg-surface p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("article", { name: "Maelis Corvoscuro" })
    ).toBeVisible();
  },
};

/** The double frame: one per page, for the record the page is about. */
export const Featured: Story = { args: { isFeatured: true } };

/** Tighter padding, for a record card that repeats down a library page. */
export const Compact: Story = { args: { isCompact: true } };
