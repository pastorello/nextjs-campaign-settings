import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import { worldMapSize } from "@/.storybook/fixtures/maps";
import GridScale from "@/app/lib/definitions/enums/geography/GridScale";
import WorldMapDialogs from "./WorldMapDialogs";

/** The dialogs the options menu opens on the place in view, one at a time. */
const meta = {
  component: WorldMapDialogs,
  args: {
    parentId: 3,
    placeTitle: "Marca di Brina",
    parentTitle: "Aerivel",
    isRoot: false,
    hasMap: true,
    readOnly: false,
    gridColumns: 40,
    gridScale: GridScale.Kingdom,
    imageSize: worldMapSize,
    openDialog: null,
    onCloseDialog: fn(),
    onMapChanged: fn(),
    onDeleted: fn(),
    onGridChanged: fn(),
  },
} satisfies Meta<typeof WorldMapDialogs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {
  play: async () => {
    await expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  },
};

export const Grid: Story = {
  args: { openDialog: "grid" },
  play: async () => {
    await screen.findByRole("dialog");
    await expect(screen.getByRole("combobox", { name: "Scala" })).toHaveValue(
      GridScale.Kingdom
    );
  },
};
