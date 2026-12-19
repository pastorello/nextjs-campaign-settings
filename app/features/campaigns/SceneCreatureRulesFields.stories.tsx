import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { toSceneCreatureDraft } from "./sceneCreatureDraft";
import SceneCreatureRulesFields from "./SceneCreatureRulesFields";

const meta = {
  component: SceneCreatureRulesFields,
  args: {
    draft: toSceneCreatureDraft(undefined),
    onChange: fn(),
    isDaggerheart: false,
    adversaryOptions: [{ label: "Bruto delle paludi", value: 9 }],
  },
} satisfies Meta<typeof SceneCreatureRulesFields>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FiveE: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("textbox")).toHaveLength(2);
  },
};

export const Daggerheart: Story = {
  args: { isDaggerheart: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).not.toBeInTheDocument();
  },
};
