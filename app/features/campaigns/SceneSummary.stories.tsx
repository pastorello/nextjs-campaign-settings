import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { exploreScene, fightScene } from "@/.storybook/fixtures/campaigns";
import SceneSummary from "./SceneSummary";

const meta = {
  component: SceneSummary,
  args: {
    scene: fightScene,
    rulesSystem: "dnd5e",
    zoneName: "Skreebar",
    partySize: 4,
    adventureTier: 1,
    targetLevel: 4,
  },
} satisfies Meta<typeof SceneSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Fight: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "L'imboscata al ponte" })
    ).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Skreebar" })).toBeVisible();
  },
};

export const NoPlace: Story = {
  args: { scene: exploreScene, zoneName: null },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("link")).not.toBeInTheDocument();
  },
};

export const Daggerheart: Story = {
  args: {
    rulesSystem: "daggerheart",
    scene: { ...fightScene, milestone: true },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Giocata")).toBeVisible();
  },
};
