import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { dashboardPath } from "@/i18n/dashboardPath";
import MobileNavLink from "./MobileNavLink";

const meta = {
  component: MobileNavLink,
  args: {
    navKey: "npc",
    href: dashboardPath("dnd5e", "/npc"),
    isCurrent: false,
  },
} satisfies Meta<typeof MobileNavLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Personaggi" })
    ).not.toHaveAttribute("aria-current");
  },
};

export const Current: Story = {
  args: { isCurrent: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Personaggi" })
    ).toHaveAttribute("aria-current", "page");
  },
};
