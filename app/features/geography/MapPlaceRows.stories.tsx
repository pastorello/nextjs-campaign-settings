import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent } from "storybook/test";

import MapPlaceRows from "./MapPlaceRows";

/** The positioned places of the map's side list. */
const meta = {
  component: MapPlaceRows,
  decorators: [
    (Story) => (
      <div className="w-72 bg-surface-raised p-2">
        <Story />
      </div>
    ),
  ],
  args: {
    shown: [
      { key: "place-1", title: "Valleferro", kindLabel: "Area" },
      { key: "place-2", title: "Torre di guardia", kindLabel: "Luogo" },
    ],
    hasPlaces: true,
    selectedKey: "place-1",
    onChoose: fn(),
  },
} satisfies Meta<typeof MapPlaceRows>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, args }) => {
    await expect(
      canvas.getByRole("button", { name: /Valleferro/ })
    ).toHaveAttribute("aria-current", "true");
    await userEvent.click(canvas.getByRole("button", { name: /Torre/ }));
    await expect(args.onChoose).toHaveBeenCalledWith("place-2");
  },
};

export const NoMatches: Story = { args: { shown: [] } };

export const Empty: Story = { args: { shown: [], hasPlaces: false } };
