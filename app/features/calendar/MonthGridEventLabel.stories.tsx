import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { campaignEvents, day } from "@/.storybook/fixtures/calendar";
import MonthGridEventLabel from "./MonthGridEventLabel";

const event = campaignEvents[0];
if (event === undefined) throw new Error("no campaign event fixture");

/** One event's text in a day cell. */
const meta = {
  component: MonthGridEventLabel,
  args: {
    placement: {
      event,
      occurrenceStartDay: day(1),
      occurrenceEndDay: day(3),
      continuesFromBefore: false,
      continuesAfter: true,
      startHour: 9,
      endHour: null,
    },
    label: "Campagna",
  },
} satisfies Meta<typeof MonthGridEventLabel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ContinuesAfter: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(event.title)).toBeVisible();
    await expect(
      canvas.getByText("(prosegue il giorno dopo)", { exact: false })
    ).toBeInTheDocument();
  },
};

export const ContinuesFromBefore: Story = {
  args: {
    placement: {
      event,
      occurrenceStartDay: day(1),
      occurrenceEndDay: day(3),
      continuesFromBefore: true,
      continuesAfter: false,
      startHour: null,
      endHour: 18,
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("(prosegue dal giorno prima)", { exact: false })
    ).toBeInTheDocument();
  },
};
