import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import Ornament from "./Ornament";

/**
 * The gilt rule under a page or card title (SPEC-035 §5.3). Use it once per
 * title, never as a section divider between paragraphs.
 */
const meta = {
  component: Ornament,
} satisfies Meta<typeof Ornament>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const svg = canvasElement.querySelector("svg");
    await expect(svg).toHaveAttribute("aria-hidden", "true");
  },
};
