import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { pinnedEntries } from "@/.storybook/fixtures/pins";
import PinnedRow from "./PinnedRow";

const [spell, npc, weapon] = pinnedEntries;

/**
 * One pinned record in the quick-reference panel (SPEC-040 §5.3): the very
 * row its list page draws, at heading level 3. With no panel around it, it
 * draws no controls.
 */
const meta = {
  component: PinnedRow,
  args: { entry: spell! },
  decorators: [
    (Story) => (
      <div className="w-[448px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PinnedRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Spell: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { level: 3, name: "Lama di brina" })
    ).toBeVisible();
  },
};

/** An NPC's row says where it is, as on its list page. */
export const Npc: Story = {
  args: { entry: npc! },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("heading", { level: 3, name: npc!.item.name })
    );
    await expect(
      await canvas.findByText("Taverna del Corvo", { exact: false })
    ).toBeVisible();
  },
};

/** A Daggerheart record: the catalogue's own row, its card an h4. */
export const DaggerheartWeapon: Story = {
  args: { entry: weapon! },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("heading", { level: 3, name: weapon!.item.name })
    );
    await expect(
      await canvas.findByRole("heading", { level: 4, name: weapon!.item.name })
    ).toBeVisible();
  },
};
