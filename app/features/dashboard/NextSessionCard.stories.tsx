import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { human } from "@/.storybook/fixtures/calendar";
import { dashboardPath } from "@/i18n/dashboardPath";
import NextSessionCard from "./NextSessionCard";
import { nextSession } from "./nextSessionStoryFixtures";

/**
 * The overview's lead card (SPEC-037 §5.7): the next session of the most
 * recently updated campaign.
 */
const meta = {
  component: NextSessionCard,
  args: {
    system: "dnd5e",
    dateSystem: human,
    session: nextSession,
  },
} satisfies Meta<typeof NextSessionCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { level: 2, name: "La Corona di Cenere" })
    ).toBeVisible();
    await expect(canvas.getByText(/Le miniere di Valleferro/)).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "Apri l'avventura" })
    ).toHaveAttribute("href", dashboardPath("dnd5e", "/adventure/3"));
    await expect(
      canvas.getByRole("link", { name: "Calendario" })
    ).toHaveAttribute("href", dashboardPath("dnd5e", "/campaign/1/calendar"));
  },
};

/** No today set and every adventure done: the campaign is the way in. */
export const NothingToPrepare: Story = {
  args: {
    session: {
      campaignId: 1,
      campaignTitle: "La Corona di Cenere",
      currentDay: null,
      currentHour: null,
      adventure: null,
      adventureCount: 2,
      partySize: 4,
      playerCount: 0,
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("Nessuna avventura da preparare")
    ).toBeVisible();
    await expect(canvas.getByText("Nessuna data impostata")).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "Apri la campagna" })
    ).toHaveAttribute("href", dashboardPath("dnd5e", "/campaign/1"));
  },
};

/** No campaign yet: an empty state that offers to create one. */
export const NoCampaign: Story = {
  args: { session: null },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Crea una campagna" })
    ).toHaveAttribute("href", dashboardPath("dnd5e", "/campaign"));
  },
};
