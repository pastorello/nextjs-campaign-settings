import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { navSectionsFor } from "./navSections";
import MobileNavSections from "./MobileNavSections";

const meta = {
  component: MobileNavSections,
  args: {
    sections: navSectionsFor("dnd5e", false),
    system: "dnd5e",
    currentItemKey: "npc",
  },
} satisfies Meta<typeof MobileNavSections>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("navigation", { name: "Navigazione principale" })
    ).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "Personaggi" })
    ).toHaveAttribute("aria-current", "page");
  },
};
