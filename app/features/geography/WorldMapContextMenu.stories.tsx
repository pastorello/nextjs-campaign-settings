import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import WorldMapContextMenu from "./WorldMapContextMenu";

/**
 * The map's right-click menu with its copy: the DM's entries, a player's
 * (marker and measuring only), and the "add place" entries hidden over an
 * existing area.
 */
const meta = {
  component: WorldMapContextMenu,
  args: {
    isOpen: true,
    position: { x: 40, y: 40, latlng: { lat: 10, lng: 20 } },
    onClose: fn(),
    onAddMarker: fn(),
    onStartMeasurement: fn(),
    editing: {
      onAddPOI: fn(),
      onAddSubMap: fn(),
      onPositionPlace: fn(),
      onAddPlaceNamed: fn(),
    },
    isAddPlaceHidden: false,
    unplacedHere: [],
    unplacedElsewhere: [],
    unpositionedCount: 0,
    blockedUnpositionedCount: 0,
  },
  // TD-166, as in `MapContextMenu`'s own stories: `role="menu"` holding
  // plain buttons (`aria-required-children`).
  parameters: { layout: "fullscreen", a11y: { test: "todo" } },
} satisfies Meta<typeof WorldMapContextMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Dm: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(
      canvas.getByRole("menu", { name: "Menu contestuale della mappa" })
    ).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: /Aggiungi luogo/ })
    );
    await expect(args.editing?.onAddPOI).toHaveBeenCalledWith(10, 20);
  },
};

export const Player: Story = {
  args: { editing: null },
  play: async ({ args, canvas, userEvent }) => {
    await expect(
      canvas.queryByRole("button", { name: /Aggiungi luogo/ })
    ).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: /Misura/ }));
    await expect(args.onStartMeasurement).toHaveBeenCalledOnce();
  },
};

/** Right-clicking inside an area: no new place on top of it. */
export const OverAnArea: Story = {
  args: { isAddPlaceHidden: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: /Aggiungi un marker temporaneo/ })
    ).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: /Aggiungi sottomappa/ })
    ).not.toBeInTheDocument();
  },
};
