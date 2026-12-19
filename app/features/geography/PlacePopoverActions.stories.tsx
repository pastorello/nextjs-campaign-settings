import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import {
  locandaDelCorvo,
  marcaDiBrina,
  torreSpezzata,
} from "@/.storybook/fixtures/maps";
import PlacePopoverActions, { OpenMapButton } from "./PlacePopoverActions";

/** The place popover's DM entries, and its "Apri mappa". */
const meta = {
  component: PlacePopoverActions,
  args: {
    place: marcaDiBrina,
    poi: null,
    onOpenDialog: fn(),
    onEditZone: fn(),
    onEditLandmark: fn(),
  },
} satisfies Meta<typeof PlacePopoverActions>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A zone: attach, edit, remove, reveal. */
export const Zone: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Rimuovi" }));
    await expect(args.onOpenDialog).toHaveBeenCalledWith("remove");
    await userEvent.click(canvas.getByRole("button", { name: "Modifica" }));
    await expect(args.onEditZone).toHaveBeenCalledWith(marcaDiBrina);
  },
};

/** A landmark: the same entries, editing through the landmark panel. */
export const Landmark: Story = {
  args: { place: null, poi: locandaDelCorvo },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Modifica" }));
    await expect(args.onEditLandmark).toHaveBeenCalledWith(locandaDelCorvo);
  },
};

/** "Apri mappa" is disabled, with the reason, until the place has a map. */
export const OpenMapWithoutMap: Story = {
  render: () => <OpenMapButton place={torreSpezzata} onOpenMap={fn()} />,
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Apri mappa" })
    ).toBeDisabled();
    await expect(
      canvas.getByText("Questo luogo non ha ancora una mappa.")
    ).toBeVisible();
  },
};
