import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import {
  campaignEvents,
  day,
  month,
  today,
} from "@/.storybook/fixtures/calendar";
import { buildMonthView } from "@/app/lib/calendar/buildMonthView";
import type CampaignEvent from "@/app/lib/definitions/interfaces/calendar/CampaignEvent";
import MonthGridDay from "./MonthGridDay";

const view = buildMonthView(month, campaignEvents, day(1));
const busyDay = view.days.find((cell) => cell.events.length > 0);
if (busyDay === undefined) throw new Error("the fixture month has no events");

/** One day of the month grid: number, moon, sign and events. */
const meta = {
  component: MonthGridDay<CampaignEvent>,
  args: {
    cell: busyDay,
    today: null,
    isActive: true,
    cellRef: () => {},
    onKeyDown: fn(),
    onFocus: fn(),
    itemKey: (event: CampaignEvent) => event.id,
    itemStyle: () => ({
      className: "bg-event-campaign/15 text-event-campaign",
      testId: "grid-event",
    }),
    isEditable: (_event: CampaignEvent): boolean => true,
    onEdit: fn(),
  },
  decorators: [
    (Story) => (
      <table role="grid" aria-label="Mese" className="w-48 table-fixed">
        <tbody>
          <tr role="row">
            <Story />
          </tr>
        </tbody>
      </table>
    ),
  ],
} satisfies Meta<typeof MonthGridDay<CampaignEvent>>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EditAnEvent: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const [event] = canvas.getAllByTestId("grid-event");
    if (!event) throw new Error("no event in the cell");
    await userEvent.click(event.querySelector("button") ?? event);
    await expect(args.onEdit).toHaveBeenCalledOnce();
  },
};

/** Before today: struck through, and said in words. */
export const Past: Story = {
  args: { today, isEditable: () => false },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("(passato)", { exact: false })
    ).toBeInTheDocument();
    await expect(canvas.queryByRole("button")).not.toBeInTheDocument();
  },
};
