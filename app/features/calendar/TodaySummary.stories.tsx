import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { human, today } from "@/.storybook/fixtures/calendar";
import TodaySummary from "./TodaySummary";

/** The current day's date, hour, light and sky (SPEC-036). */
const meta = {
  component: TodaySummary,
  args: {
    currentDay: today,
    currentHour: 15,
    isUnderground: false,
    displaySystem: human,
    moonReferenceDay: today - 14,
  },
} satisfies Meta<typeof TodaySummary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WinterSunset: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("today-light")).toHaveTextContent(
      "Tramonto"
    );
    await expect(canvas.getByTestId("today-sky")).toHaveTextContent(
      "Luna piena"
    );
  },
};

export const NoHourUnderground: Story = {
  args: { currentHour: null, isUnderground: true, moonReferenceDay: null },
  play: async ({ canvas }) => {
    await expect(canvas.queryByTestId("today-light")).not.toBeInTheDocument();
    await expect(
      canvas.getByText("Nessuna luce naturale quaggiù.")
    ).toBeVisible();
  },
};
