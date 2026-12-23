import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import MapFileDropZone from "./MapFileDropZone";

/** Picking a map's image, for a new world or an existing place (SPEC-007). */
const meta = {
  component: MapFileDropZone,
  args: { label: "Mappa", file: null, onFile: fn() },
} satisfies Meta<typeof MapFileDropZone>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Scegli un'immagine" })
    ).toBeVisible();
    await expect(canvas.getByText(/oppure trascinala qui/)).toBeVisible();
  },
};

export const Chosen: Story = {
  args: { file: new File(["png"], "mondo.png", { type: "image/png" }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("mondo.png")).toBeVisible();
  },
};
