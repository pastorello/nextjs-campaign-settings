import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { dashboardPath } from "@/i18n/dashboardPath";

import EditToggle from "./EditToggle";

/**
 * A list page header's "Modifica" and an admin list's "Fine modifica"
 * (SPEC-037 §5.2), in place of the sidebar's pencils. A player's read-only
 * view shows neither (the toolbar's Viewer switch).
 */
const meta = {
  component: EditToggle,
  parameters: {
    nextjs: {
      navigation: {
        pathname: dashboardPath("dnd5e", "/spells"),
        segments: [["system", "dnd5e"]],
      },
    },
  },
} satisfies Meta<typeof EditToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Edit: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Modifica" })
    ).toHaveAttribute("href", dashboardPath("dnd5e", "/admin/spells"));
  },
};

export const DoneEditing: Story = {
  parameters: {
    nextjs: {
      navigation: {
        pathname: dashboardPath("dnd5e", "/admin/spells"),
        segments: [["system", "dnd5e"]],
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Fine modifica" })
    ).toHaveAttribute("href", dashboardPath("dnd5e", "/spells"));
  },
};
