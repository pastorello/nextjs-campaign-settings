import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import EventListItem from "./EventListItem";

/** One event in the list: details and actions, or its edit form. */
const meta = {
  component: EventListItem,
  args: {
    attributes: {
      className: "rounded-md border border-rule p-3",
      testId: "event",
    },
    isEditing: false,
    isEditable: true,
    details: <p>Marcia sul valico</p>,
    renderForm: () => <p>Modulo di modifica</p>,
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
} satisfies Meta<typeof EventListItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Actions: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Elimina" }));
    await expect(args.onDelete).toHaveBeenCalledOnce();
  },
};

export const ReadOnly: Story = {
  args: { isEditable: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).not.toBeInTheDocument();
  },
};

export const Editing: Story = {
  args: { isEditing: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Modulo di modifica")).toBeVisible();
  },
};
