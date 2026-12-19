import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import {
  fightScene,
  magicItemOptions,
  treasureOptions,
} from "@/.storybook/fixtures/campaigns";
import type Loot from "@/app/lib/definitions/interfaces/campaign/Loot";
import LootSummary from "./LootSummary";

const [coins, compass] = fightScene.loot as [Loot, Loot];

const meta = {
  component: LootSummary,
  args: {
    row: coins,
    currencyUnit: "silver",
    magicItemOptions,
    treasureOptions,
  },
} satisfies Meta<typeof LootSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithValue: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/borsa di monete/)).toBeVisible();
    await expect(canvas.getByText(/×1/)).toBeVisible();
  },
};

export const LinkedMagicItemTaken: Story = {
  args: { row: compass },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(`(${magicItemOptions[0]?.label ?? ""})`)
    ).toBeVisible();
  },
};

export const DaggerheartGold: Story = {
  args: {
    row: { ...coins, value: null, gold: 12, dhWeaponId: 7 },
    equipmentOptions: {
      weapons: [{ label: "Spada lunga", value: 7 }],
      armor: [],
      loot: [],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("(Spada lunga)")).toBeVisible();
  },
};
