import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { human, universal } from "@/.storybook/fixtures/calendar";
import DateSystemRow from "./DateSystemRow";

/** One date system in the panel, with its actions. */
const meta = {
  component: DateSystemRow,
  args: {
    system: { ...human, isDefault: false },
    onSetDefault: fn(),
    onEdit: fn(),
    onDelete: fn(),
  },
  decorators: [
    (Story) => (
      <ul>
        <Story />
      </ul>
    ),
  ],
} satisfies Meta<typeof DateSystemRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const MakeDefault: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Rendi predefinito" })
    );
    await expect(args.onSetDefault).toHaveBeenCalledOnce();
  },
};

/** The universal count is never deleted. */
export const Universal: Story = {
  args: { system: universal },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText("Calendario universale")[0]).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: "Elimina" })
    ).not.toBeInTheDocument();
  },
};
