import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen } from "storybook/test";

import { human, systems, universal } from "@/.storybook/fixtures/calendar";
import DateSystemToggle from "./DateSystemToggle";

/** The viewer's choice of date system, kept in a cookie (SPEC-014 §5.2). */
const meta = {
  component: DateSystemToggle,
  args: { systems, selectedId: universal.id },
} satisfies Meta<typeof DateSystemToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Mostra le date in" })
    ).toHaveTextContent(universal.name);
  },
};

export const Switch: Story = {
  decorators: [
    (Story) => (
      <div className="pb-32">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: "Mostra le date in" });
    await userEvent.click(button);
    await userEvent.click(
      await screen.findByRole("option", { name: human.name })
    );
    await expect(button).toHaveTextContent(human.name);
  },
};
