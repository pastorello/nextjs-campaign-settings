import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import NameListFieldset from "./NameListFieldset";

/** A fixed-length list of names, such as a week's days. */
const meta = {
  component: NameListFieldset,
  args: {
    legend: "Giorni della settimana",
    names: ["Lunedì", "Martedì", ""],
    itemLabel: (number: number) => `Giorno ${number}`,
    gridClassName: "sm:grid-cols-3",
    onChange: fn(),
  },
} satisfies Meta<typeof NameListFieldset>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TypeAName: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Giorno 3" }),
      "M"
    );
    await expect(args.onChange).toHaveBeenCalledWith([
      "Lunedì",
      "Martedì",
      "M",
    ]);
  },
};
