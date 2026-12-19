import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { fightScene } from "@/.storybook/fixtures/campaigns";
import type { SceneCreatureWithAdversary } from "@/app/lib/data/campaigns/fetchAdventureWithScenes";
import SceneCreatureSummary from "./SceneCreatureSummary";

const [bandit, aldric] = fightScene.creatures as [
  SceneCreatureWithAdversary,
  SceneCreatureWithAdversary,
];

const meta = {
  component: SceneCreatureSummary,
  args: {
    creature: bandit,
    rulesSystem: "dnd5e",
    partySize: 4,
    isFight: false,
  },
} satisfies Meta<typeof SceneCreatureSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithStatsLink: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/150/)).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: /Predone del passo/ })
    ).toHaveAttribute("href", "https://example.test/predone");
  },
};

export const LinkedNpc: Story = {
  args: { creature: aldric, npcName: "Aldric Valmonte" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: /Aldric Valmonte/ })
    ).toBeVisible();
  },
};

export const Daggerheart: Story = {
  args: { rulesSystem: "daggerheart" },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("Assegnato")).not.toBeInTheDocument();
  },
};
