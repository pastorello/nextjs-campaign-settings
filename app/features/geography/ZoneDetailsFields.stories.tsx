import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent } from "storybook/test";

import ZoneDetailsFields from "./ZoneDetailsFields";

/** The text and picture fields of the place edit panel. */
const meta = {
  component: ZoneDetailsFields,
  decorators: [
    (Story) => (
      <form className="flex max-w-md flex-col gap-4">
        <Story />
      </form>
    ),
  ],
  args: {
    draft: { name: "Marca di Brina", notes: "", image: null, aliases: "" },
    onChange: fn(),
    storedDescription: null,
  },
} satisfies Meta<typeof ZoneDetailsFields>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: "Nome" }), "!");
    await expect(args.onChange).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Marca di Brina!" })
    );
  },
};
