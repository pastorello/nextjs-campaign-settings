import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, waitFor, within } from "storybook/test";

import { day, human, month, systems } from "@/.storybook/fixtures/calendar";
import { dateToUniversalDay } from "@/app/lib/calendar/dateToUniversalDay";
import WorldDateInput from "./WorldDateInput";

/** Entering a date in any date system (SPEC-014 §5.8). */
const meta = {
  component: WorldDateInput,
  args: {
    legend: "Inizio",
    systems,
    value: { universalDay: day(3), hour: null },
    initialSystemId: human.id,
    onChange: fn(),
  },
} satisfies Meta<typeof WorldDateInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Filled: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("group", { name: "Inizio" })).toBeVisible();
    await expect(canvas.getByLabelText("Giorno")).toHaveValue(3);
  },
};

export const Empty: Story = {
  args: { value: { universalDay: null, hour: null } },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("Giorno")).toHaveValue(null);
  },
};

export const EditDay: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByLabelText("Giorno");
    await userEvent.clear(input);
    await userEvent.type(input, "7");
    await waitFor(() =>
      expect(args.onChange).toHaveBeenLastCalledWith({
        universalDay: day(7),
        hour: null,
      })
    );
  },
};

export const WithError: Story = {
  args: { error: "La fine precede l'inizio." },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("La fine precede l'inizio.")).toBeVisible();
  },
};

/** The month is the styled select, in the system's own order (SPEC-038 T2). */
export const ChooseMonth: Story = {
  decorators: [
    (Story) => (
      <div className="pb-64">
        <Story />
      </div>
    ),
  ],
  play: async ({ args, canvas, userEvent }) => {
    const select = canvas.getByLabelText("Mese");
    const months = within(select).getAllByRole("option");
    await expect(months.map((option) => option.textContent)).toEqual(
      human.monthNames
    );
    await userEvent.selectOptions(select, human.monthNames[1]!);
    await waitFor(() =>
      expect(args.onChange).toHaveBeenLastCalledWith({
        universalDay: dateToUniversalDay({ ...month, monthIndex: 1, day: 3 }),
        hour: null,
      })
    );
  },
};

/** A field that stores a day only (SPEC-039's in-world day): no hour. */
export const DayOnly: Story = {
  args: { withHour: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("Giorno")).toHaveValue(3);
    await expect(canvas.queryByLabelText("Ora")).not.toBeInTheDocument();
  },
};
