import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import OnThisPage from "./OnThisPage";

/** Links to a long record page's own sections (SPEC-037 §5.7). */
const meta = {
  component: OnThisPage,
  args: {
    title: "In questa pagina",
    sections: [
      { id: "class-features", title: "Privilegi di classe" },
      { id: "subclasses", title: "Sottoclassi" },
    ],
  },
} satisfies Meta<typeof OnThisPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "In questa pagina" });
    await expect(nav).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "Sottoclassi" })
    ).toHaveAttribute("href", "#subclasses");
  },
};
