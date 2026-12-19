import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { human } from "@/.storybook/fixtures/calendar";
import NextSessionFacts from "./NextSessionFacts";
import { nextSession } from "./nextSessionStoryFixtures";

const meta = {
  component: NextSessionFacts,
  args: { session: nextSession, dateSystem: human },
} satisfies Meta<typeof NextSessionFacts>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("Nessuna data impostata")).toBeNull();
  },
};

export const NoDateSystem: Story = {
  args: { dateSystem: null },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Nessuna data impostata")).toBeVisible();
  },
};
