import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { adventure } from "@/.storybook/fixtures/campaigns";
import { toAdventureInfoDraft } from "./adventureInfoDraft";
import AdventureTargetFields from "./AdventureTargetFields";

const meta = {
  component: AdventureTargetFields,
  args: {
    draft: toAdventureInfoDraft(adventure),
    onChange: fn(),
    isDaggerheart: false,
  },
} satisfies Meta<typeof AdventureTargetFields>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FiveE: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("textbox")).toHaveLength(4);
  },
};

export const Daggerheart: Story = {
  args: { isDaggerheart: true },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("textbox")).toHaveLength(3);
  },
};
