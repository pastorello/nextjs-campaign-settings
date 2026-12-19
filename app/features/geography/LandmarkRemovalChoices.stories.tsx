import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent } from "storybook/test";

import RemovalOutcome from "@/app/lib/definitions/types/RemovalOutcome";
import LandmarkRemovalChoices from "./LandmarkRemovalChoices";

/** The two named outcomes of removing a landmark (SPEC-023). */
const meta = {
  component: LandmarkRemovalChoices,
  args: {
    impact: { npcCount: 2, deityCount: 1 },
    landmarkTitle: "Locanda del Corvo",
    parentTitle: "Valleferro",
    value: null,
    onChange: fn(),
  },
} satisfies Meta<typeof LandmarkRemovalChoices>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getAllByRole("radio")[0]!);
    await expect(args.onChange).toHaveBeenCalledWith(RemovalOutcome.unplace);
  },
};

export const NobodyThere: Story = {
  args: { impact: { npcCount: 0, deityCount: 0 } },
};
