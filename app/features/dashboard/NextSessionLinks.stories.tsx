import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { dashboardPath } from "@/i18n/dashboardPath";
import NextSessionLinks from "./NextSessionLinks";
import { nextSession } from "./nextSessionStoryFixtures";

const meta = {
  component: NextSessionLinks,
  args: { session: nextSession, system: "dnd5e" },
} satisfies Meta<typeof NextSessionLinks>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithAdventure: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Apri l'avventura" })
    ).toHaveAttribute("href", dashboardPath("dnd5e", "/adventure/3"));
  },
};

export const WithoutAdventure: Story = {
  args: { session: { ...nextSession, adventure: null } },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("link")).toHaveLength(2);
  },
};
