import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, within } from "storybook/test";

import { human, systems, today } from "@/.storybook/fixtures/calendar";
import WorldDayDialog from "./WorldDayDialog";

/** "Imposta data" for a one-day setting, such as the campaign's today. */
const meta = {
  component: WorldDayDialog,
  args: {
    title: "Oggi nella campagna",
    legend: "Giorno corrente",
    testId: "world-day-dialog",
    systems,
    initialDay: today,
    initialSystemId: human.id,
    errorSummary: null,
    isPending: false,
    onCancel: fn(),
    onSave: fn(),
  },
} satisfies Meta<typeof WorldDayDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Save: Story = {
  play: async ({ args, userEvent }) => {
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Salva" })
    );
    await expect(args.onSave).toHaveBeenCalledWith(today);
  },
};

/** No date yet: nothing to save until one is typed. */
export const Unset: Story = {
  args: { initialDay: null },
  play: async () => {
    const dialog = await screen.findByRole("dialog");
    await expect(
      within(dialog).getByRole("button", { name: "Salva" })
    ).toBeDisabled();
  },
};
