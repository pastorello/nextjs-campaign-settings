import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { npcPlacements } from "@/.storybook/fixtures/npcs";
import PageType from "@/app/lib/definitions/types/PageType";
import PlacementControls from "./PlacementControls";

const meta = {
  component: PlacementControls,
  args: {
    pageType: PageType.Npc,
    entityId: 1,
    placement: npcPlacements[1],
    label: npcPlacements[1]?.place ?? "Sconosciuta",
  },
} satisfies Meta<typeof PlacementControls>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Placed: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: /Taverna del Corvo/ })
    ).toBeVisible();
    await expect(canvas.getByRole("link")).toBeVisible();
  },
};

/** Nobody placed it yet: "Sconosciuta", and no map shortcut. */
export const Unplaced: Story = {
  args: { placement: undefined, label: "Sconosciuta" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: /Sconosciuta/ })
    ).toBeVisible();
    await expect(canvas.queryByRole("link")).toBeNull();
  },
};
