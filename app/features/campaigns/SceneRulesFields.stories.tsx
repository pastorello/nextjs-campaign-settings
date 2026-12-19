import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import SceneKind from "@/app/lib/definitions/enums/campaign/SceneKind";
import { toSceneDraft } from "./sceneDraft";
import SceneRulesFields from "./SceneRulesFields";

const meta = {
  component: SceneRulesFields,
  args: {
    draft: toSceneDraft(undefined),
    onChange: fn(),
    isDaggerheart: false,
  },
} satisfies Meta<typeof SceneRulesFields>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FiveE: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).toBeVisible();
  },
};

export const DaggerheartFight: Story = {
  args: {
    isDaggerheart: true,
    draft: { ...toSceneDraft(undefined), kind: SceneKind.Fight },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("group")).toBeVisible();
  },
};

export const DaggerheartExplore: Story = {
  args: {
    isDaggerheart: true,
    draft: { ...toSceneDraft(undefined), kind: SceneKind.Explore },
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("group")).not.toBeInTheDocument();
  },
};
