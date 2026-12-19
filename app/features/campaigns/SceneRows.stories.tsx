import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import {
  fightScene,
  magicItemOptions,
  npcOptions,
  treasureOptions,
} from "@/.storybook/fixtures/campaigns";
import SceneRows from "./SceneRows";

const meta = {
  component: SceneRows,
  args: {
    scene: fightScene,
    rulesSystem: "dnd5e",
    partySize: 4,
    currencyUnit: "silver",
    npcOptions,
    magicItemOptions,
    treasureOptions,
  },
} satisfies Meta<typeof SceneRows>;

export default meta;
type Story = StoryObj<typeof meta>;

export const CreaturesAndLoot: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Predone del passo")).toBeVisible();
    await expect(canvas.getByText(/borsa di monete/)).toBeVisible();
  },
};
