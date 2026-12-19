import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { MapStage, waitForMap, worldMapSize } from "@/.storybook/fixtures/maps";
import GridScale from "@/app/lib/definitions/enums/geography/GridScale";
import WorldMapControls from "./WorldMapControls";

/**
 * The controls over the map: the DM's options menu, the grid toggle and
 * "clear temporary markers". They sit on a real Leaflet map (`MapStage`).
 */
const meta = {
  component: WorldMapControls,
  args: {
    hasMap: true,
    isRoot: false,
    readOnly: false,
    gridColumns: 40,
    gridScale: GridScale.Kingdom,
    imageSize: worldMapSize,
    isGridVisible: false,
    markerCount: 0,
    isMeasuring: false,
    onExitMeasure: fn(),
    onToggleGrid: fn(),
    onOpenDialog: fn(),
    onClearMarkers: fn(),
  },
  render: (args) => (
    <MapStage>
      <WorldMapControls {...args} />
    </MapStage>
  ),
} satisfies Meta<typeof WorldMapControls>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Dm: Story = {
  play: async ({ args, canvasElement, canvas, userEvent }) => {
    await waitForMap(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Opzioni mappa" })
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "Configura la griglia" })
    );
    await expect(args.onOpenDialog).toHaveBeenCalledWith("grid");
  },
};

/** A player toggles the DM's grid but has no options menu. */
export const Player: Story = {
  args: { readOnly: true },
  play: async ({ args, canvasElement, canvas, userEvent }) => {
    await waitForMap(canvasElement);
    await expect(
      canvas.queryByRole("button", { name: "Opzioni mappa" })
    ).not.toBeInTheDocument();
    await userEvent.click(
      canvas.getByRole("button", { name: "Mostra la griglia" })
    );
    await expect(args.onToggleGrid).toHaveBeenCalledOnce();
  },
};

export const WithTemporaryMarkers: Story = {
  args: { markerCount: 2 },
  play: async ({ args, canvasElement, canvas, userEvent }) => {
    await waitForMap(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Rimuovi 2 marker temporanei" })
    );
    await expect(args.onClearMarkers).toHaveBeenCalledOnce();
  },
};
