import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import {
  human,
  ownerOptions,
  systems,
  today,
} from "@/.storybook/fixtures/calendar";
import CampaignCalendarHeader from "./CampaignCalendarHeader";

/** The top of the campaign calendar, the same in both views. */
const meta = {
  component: CampaignCalendarHeader,
  args: {
    system: "dnd5e",
    campaign: { id: 1, currentDay: today },
    systems,
    displaySystem: human,
    adventures: ownerOptions.adventures,
    adventureId: null,
    view: "grid",
  },
} satisfies Meta<typeof CampaignCalendarHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "Calendario della campagna" })
    ).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "Torna alla campagna" })
    ).toBeVisible();
  },
};
