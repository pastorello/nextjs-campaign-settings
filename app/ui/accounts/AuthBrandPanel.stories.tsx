import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import AuthBrandPanel from "./AuthBrandPanel";

/** Breathing room the logo keeps from the tile's edges, in CSS pixels. */
const MIN_INSET = 12;

/**
 * The rubric tile above the login and sign-up forms, at the width those
 * pages give it (`max-w-100` less `p-4`). The play function guards the
 * regression Turu reported on 2026-12-11: with a fixed height and Cinzel's
 * wider "Campaign", the name touched the tile's right edge and the map
 * spilled past its top and bottom.
 */
const meta = {
  component: AuthBrandPanel,
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <div className="w-[368px]">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, canvasElement }) => {
    const name = await canvas.findByText("Campaign Settings");
    const tile = canvasElement.querySelector(".bg-accent");
    const map = tile?.querySelector("svg");
    if (!tile || !map) throw new Error("brand tile not rendered");
    await document.fonts.ready;

    const outer = tile.getBoundingClientRect();
    for (const part of [name, map]) {
      const box = part.getBoundingClientRect();
      await expect(box.left - outer.left).toBeGreaterThanOrEqual(MIN_INSET);
      await expect(outer.right - box.right).toBeGreaterThanOrEqual(MIN_INSET);
      await expect(box.top - outer.top).toBeGreaterThanOrEqual(MIN_INSET);
      await expect(outer.bottom - box.bottom).toBeGreaterThanOrEqual(MIN_INSET);
    }
  },
} satisfies Meta<typeof AuthBrandPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const English: Story = { globals: { locale: "en" } };
