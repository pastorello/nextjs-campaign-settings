import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import TabNav from "./TabNav";

/** A page's tabs as links, the open one marked (SPEC-037 §5.7). */
const meta = {
  component: TabNav,
  args: {
    label: "Sezioni della campagna",
    current: "adventures",
    items: [
      { key: "adventures", label: "Avventure", href: "/campaign/1" },
      {
        key: "calendar",
        label: "Calendario",
        href: "/campaign/1?tab=calendar",
      },
      { key: "players", label: "Giocatori", href: "/campaign/1?tab=players" },
    ],
  },
} satisfies Meta<typeof TabNav>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Avventure" })
    ).toHaveAttribute("aria-current", "page");
    await expect(
      canvas.getByRole("link", { name: "Calendario" })
    ).not.toHaveAttribute("aria-current");
  },
};
