import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent } from "storybook/test";

import RemovalOutcome from "@/app/lib/definitions/types/RemovalOutcome";
import PlaceRemovalChoices from "./PlaceRemovalChoices";

/** The two named outcomes of removing a place (SPEC-023). */
const meta = {
  component: PlaceRemovalChoices,
  args: {
    impact: { placeCount: 2, npcCount: 1, deityCount: 0 },
    placeTitle: "Torre di guardia",
    parentTitle: "Valleferro",
    value: null,
    onChange: fn(),
  },
} satisfies Meta<typeof PlaceRemovalChoices>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, args }) => {
    const radios = canvas.getAllByRole("radio");
    await userEvent.click(radios[1]!);
    await expect(args.onChange).toHaveBeenCalledWith(RemovalOutcome.delete);
  },
};

export const DeleteChosen: Story = { args: { value: RemovalOutcome.delete } };
