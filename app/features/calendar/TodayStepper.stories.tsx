import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { today } from "@/.storybook/fixtures/calendar";
import TodayStepper from "./TodayStepper";

/** A day or an hour either way, or straight to an hour. */
const meta = {
  component: TodayStepper,
  args: {
    currentDay: today,
    currentHour: 15,
    isSaving: false,
    onMoveDays: fn(),
    onMoveHours: fn(),
    onHourChange: fn(),
  },
} satisfies Meta<typeof TodayStepper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Step: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Giorno successivo" })
    );
    await expect(args.onMoveDays).toHaveBeenCalledWith(1);
    await userEvent.click(
      canvas.getByRole("button", { name: "Un'ora indietro" })
    );
    await expect(args.onMoveHours).toHaveBeenCalledWith(-1);
  },
};

/** Day zero at midnight: nothing earlier to step back to. */
export const FirstHour: Story = {
  args: { currentDay: 0, currentHour: 0 },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Un'ora indietro" })
    ).toBeDisabled();
  },
};
