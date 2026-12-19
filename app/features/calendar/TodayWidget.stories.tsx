import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, mocked, screen, waitFor } from "storybook/test";

import { human, systems, today } from "@/.storybook/fixtures/calendar";
import updateCampaignToday from "@/app/lib/data/calendar/updateCampaignToday";
import TodayWidget from "./TodayWidget";

/** The campaign page's current-day card and its modal (SPEC-036). */
const meta = {
  component: TodayWidget,
  args: {
    campaignId: 1,
    systems,
    displaySystem: human,
    moonReferenceDay: today,
    today: {
      currentDay: today,
      currentHour: 7,
      temperature: "mildCold",
      environment: "mountain",
      weatherSeed: 0,
    },
  },
  beforeEach: () => {
    mocked(updateCampaignToday).mockResolvedValue({ ok: true });
  },
} satisfies Meta<typeof TodayWidget>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const Opened: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Gestisci il giorno" })
    );
    await waitFor(() =>
      expect(screen.getByTestId("today-panel")).toBeVisible()
    );
  },
};

export const Unset: Story = {
  args: {
    today: {
      currentDay: null,
      currentHour: null,
      temperature: "normal",
      environment: "plains",
      weatherSeed: 0,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Nessun giorno corrente/)).toBeVisible();
  },
};
