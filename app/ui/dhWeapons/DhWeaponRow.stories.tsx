import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { harpoon, dhPage } from "@/.storybook/fixtures/daggerheart";
import DhWeaponRow from "./DhWeaponRow";

/**
 * One row of the list (and of the quick-reference panel, SPEC-040 §5.3):
 * collapsed by default, its card one heading level below once expanded.
 */
const meta = {
  component: DhWeaponRow,
  args: { item: harpoon, headingLevel: "h2" },
  parameters: { nextjs: dhPage("/weapons") },
  decorators: [
    (Story) => (
      <div className="w-[720px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DhWeaponRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Collapsed: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { level: 2, name: harpoon.name })
    ).toBeVisible();
  },
};

/** In the panel the row is an h3, so its card's heading is an h4. */
export const ExpandedInThePanel: Story = {
  args: { headingLevel: "h3" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("heading", { level: 3, name: harpoon.name })
    );
    await expect(
      await canvas.findByRole("heading", { level: 4, name: harpoon.name })
    ).toBeVisible();
  },
};
