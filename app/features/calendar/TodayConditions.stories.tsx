import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { today } from "@/.storybook/fixtures/calendar";
import TodayConditions from "./TodayConditions";

/** Temperature, environment and the weather generated from them. */
const meta = {
  component: TodayConditions,
  args: {
    campaignId: 1,
    today: {
      currentDay: today,
      currentHour: 15,
      temperature: "normal",
      environment: "forest",
      weatherSeed: 0,
    },
    isSaving: false,
    onSave: fn(),
  },
} satisfies Meta<typeof TodayConditions>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Reroll: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByTestId("today-weather")).not.toBeEmptyDOMElement();
    await userEvent.click(canvas.getByRole("button", { name: "Rigenera" }));
    await expect(args.onSave).toHaveBeenCalledWith({ weatherSeed: 1 });
  },
};

/** No current day: no weather to describe yet. */
export const NoDay: Story = {
  args: {
    today: {
      currentDay: null,
      currentHour: null,
      temperature: "normal",
      environment: "forest",
      weatherSeed: 0,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByTestId("today-weather")).not.toBeInTheDocument();
  },
};
