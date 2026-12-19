import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { exploreScene, fightScene } from "@/.storybook/fixtures/campaigns";
import SceneRules from "./SceneRules";

const meta = {
  component: SceneRules,
  args: {
    scene: fightScene,
    rulesSystem: "dnd5e",
    partySize: 4,
    adventureTier: 1,
    targetLevel: 4,
  },
} satisfies Meta<typeof SceneRules>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FightXp: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/450/)).toBeVisible();
  },
};

export const NoAward: Story = {
  args: { scene: exploreScene },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/—/)).toBeVisible();
  },
};

export const DaggerheartMilestone: Story = {
  args: {
    rulesSystem: "daggerheart",
    scene: { ...exploreScene, milestone: true },
  },
};
