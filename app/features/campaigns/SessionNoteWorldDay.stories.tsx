import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { day, human, systems } from "@/.storybook/fixtures/calendar";
import SessionNoteWorldDay from "./SessionNoteWorldDay";

const meta = {
  component: SessionNoteWorldDay,
  args: {
    legend: "Data nel mondo",
    value: { hasWorldDay: true, worldDay: day(12) },
    onChange: fn(),
    systems,
    displaySystemId: human.id,
  },
} satisfies Meta<typeof SessionNoteWorldDay>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithDay: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("group", { name: /Data nel mondo/ })
    ).toBeVisible();
  },
};

export const NoDay: Story = {
  args: { value: { hasWorldDay: false, worldDay: null } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("group")).not.toBeInTheDocument();
  },
};
