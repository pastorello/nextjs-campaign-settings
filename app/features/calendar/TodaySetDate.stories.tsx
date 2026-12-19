import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { human, systems, today } from "@/.storybook/fixtures/calendar";
import TodaySetDate from "./TodaySetDate";

/** "Vai a una data": any date, in any of the world's systems. */
const meta = {
  component: TodaySetDate,
  args: {
    systems,
    displaySystem: human,
    initialValue: { universalDay: today, hour: 15 },
    isOpen: false,
    isPending: false,
    onSet: fn(),
  },
} satisfies Meta<typeof TodaySetDate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SetTheShownDate: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByText("Vai a una data"));
    await userEvent.click(canvas.getByRole("button", { name: "Imposta" }));
    await expect(args.onSet).toHaveBeenCalledWith({
      universalDay: today,
      hour: 15,
    });
  },
};

/** No current day yet: open from the start, nothing to set until chosen. */
export const Unset: Story = {
  args: { initialValue: { universalDay: null, hour: null }, isOpen: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Imposta" })
    ).toBeDisabled();
  },
};
