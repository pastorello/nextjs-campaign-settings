import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, mocked, screen, waitFor } from "storybook/test";

import { human, systems, today } from "@/.storybook/fixtures/calendar";
import updateCampaignToday from "@/app/lib/data/calendar/updateCampaignToday";
import TodayPanel from "./TodayPanel";

/** The campaign's current day, as its modal shows it (SPEC-036). */
const meta = {
  component: TodayPanel,
  args: {
    campaignId: 1,
    systems,
    displaySystem: human,
    moonReferenceDay: today - 14,
    today: {
      currentDay: today,
      currentHour: 15,
      temperature: "normal",
      environment: "forest",
      weatherSeed: 0,
    },
  },
  beforeEach: () => {
    mocked(updateCampaignToday).mockResolvedValue({ ok: true });
  },
} satisfies Meta<typeof TodayPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The fixture day is in early winter, so 15:00 is already sunset. */
export const WinterSunset: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("today-light")).toHaveTextContent(
      "Tramonto"
    );
    await expect(canvas.getByTestId("today-sky")).toHaveTextContent(
      "Luna piena"
    );
    await expect(canvas.getByTestId("today-weather")).not.toBeEmptyDOMElement();
  },
};

export const NextDay: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Giorno successivo" })
    );
    await waitFor(() =>
      expect(updateCampaignToday).toHaveBeenCalledWith(1, {
        currentDay: today + 1,
      })
    );
  },
};

export const ExtremeColdOnAGlacier: Story = {
  args: {
    today: {
      currentDay: today,
      currentHour: 2,
      temperature: "extremeCold",
      environment: "glacier",
      weatherSeed: 4,
    },
  },
};

export const Underground: Story = {
  args: {
    today: {
      currentDay: today,
      currentHour: 22,
      temperature: "mildCold",
      environment: "underground",
      weatherSeed: 0,
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("Nessuna luce naturale quaggiù.")
    ).toBeVisible();
  },
};

export const NoMoonReference: Story = {
  args: { moonReferenceDay: null },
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
    await expect(canvas.getByTestId("today-unset")).toBeVisible();
    await expect(canvas.queryByTestId("today-weather")).not.toBeInTheDocument();
  },
};

/** The environment list keeps its two headings in the styled select (SPEC-038 T2). */
export const EnvironmentGroups: Story = {
  decorators: [
    (Story) => (
      <div className="pb-64">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByLabelText("Ambiente"));
    await expect(
      await screen.findByRole("group", { name: "Ambienti estremi" })
    ).toBeVisible();
    await userEvent.click(screen.getByRole("option", { name: "Artico" }));
    await waitFor(() =>
      expect(updateCampaignToday).toHaveBeenCalledWith(1, {
        environment: "arctic",
      })
    );
  },
};
