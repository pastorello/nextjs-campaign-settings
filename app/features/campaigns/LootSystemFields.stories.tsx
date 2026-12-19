import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import {
  magicItemOptions,
  treasureOptions,
} from "@/.storybook/fixtures/campaigns";
import { toLootDraft } from "./lootDraft";
import LootSystemFields from "./LootSystemFields";

const meta = {
  component: LootSystemFields,
  args: {
    draft: toLootDraft(undefined, "gold"),
    onChange: fn(),
    isDaggerheart: false,
    currencyUnit: "gold",
    magicItemOptions,
    treasureOptions,
    equipmentOptions: {
      weapons: [{ label: "Spada lunga", value: 7 }],
      armor: [],
      loot: [],
    },
  },
} satisfies Meta<typeof LootSystemFields>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FiveE: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: /Valore/ })).toBeVisible();
  },
};

export const Daggerheart: Story = {
  args: { isDaggerheart: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: /Oro/ })).toBeVisible();
  },
};
