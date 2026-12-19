import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, mocked, screen, waitFor } from "storybook/test";

import { locandaDelCorvo, marcaDiBrina } from "@/.storybook/fixtures/maps";
import fetchLandmarkDeletionImpact from "@/app/lib/data/maps/fetchLandmarkDeletionImpact";
import fetchPlaceDeletionImpact from "@/app/lib/data/maps/fetchPlaceDeletionImpact";
import PlacePopoverDialogs from "./PlacePopoverDialogs";

/**
 * The dialogs the place popover's entries open, one at a time. Their reads
 * are Server Actions, spies here (ADR-0021).
 */
const meta = {
  component: PlacePopoverDialogs,
  args: {
    target: { kind: "zone", place: marcaDiBrina },
    openDialog: "remove",
    parentId: 1,
    parentTitle: "Aerivel",
    onCloseDialog: fn(),
    onAttached: fn(),
    onUnplace: fn(),
    onDeleted: fn(),
    onUnplaceLandmark: fn(),
    onDeleteLandmark: fn(),
  },
  beforeEach: () => {
    mocked(fetchPlaceDeletionImpact).mockResolvedValue({
      placeCount: 0,
      npcCount: 0,
      deityCount: 0,
    });
    mocked(fetchLandmarkDeletionImpact).mockResolvedValue({
      npcCount: 0,
      deityCount: 0,
    });
  },
} satisfies Meta<typeof PlacePopoverDialogs>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A zone's "Rimuovi": take it off the map, or delete it. */
export const RemoveZone: Story = {
  play: async () => {
    await waitFor(async () =>
      expect(
        await screen.findByRole("dialog", {
          name: "Rimuovere «Marca di Brina»?",
        })
      ).toBeVisible()
    );
  },
};

/** A landmark's "Rimuovi" asks the same question of the landmark. */
export const RemoveLandmark: Story = {
  args: { target: { kind: "poi", poi: locandaDelCorvo, poiId: 5 } },
  play: async () => {
    await waitFor(async () =>
      expect(
        await screen.findByRole("dialog", {
          name: /Locanda del Corvo/,
        })
      ).toBeVisible()
    );
  },
};

/** Nothing open: no dialog is on the page. */
export const Closed: Story = {
  args: { openDialog: null },
  play: async () => {
    await expect(screen.queryByRole("dialog")).toBeNull();
  },
};
