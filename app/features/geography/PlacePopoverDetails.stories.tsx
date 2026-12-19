import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, mocked, waitFor } from "storybook/test";

import { marcaDiBrina } from "@/.storybook/fixtures/maps";
import fetchEntitiesAtPlace from "@/app/lib/data/maps/fetchEntitiesAtPlace";
import PlacePopoverDetails, { PlacePopoverHeader } from "./PlacePopoverDetails";

/** What the place popover shows about its place. */
const meta = {
  component: PlacePopoverDetails,
  args: {
    place: marcaDiBrina,
    title: marcaDiBrina.title,
    description: marcaDiBrina.description,
    entityListTarget: { zoneId: marcaDiBrina.id },
    entitiesRefreshKey: 0,
    readOnly: false,
  },
  beforeEach: () => {
    mocked(fetchEntitiesAtPlace).mockResolvedValue([
      { id: 11, name: "Mirelda Fosca", type: "npc", image: null },
    ]);
  },
} satisfies Meta<typeof PlacePopoverDetails>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Zone: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Una costa battuta dal vento/)).toBeVisible();
    await waitFor(async () =>
      expect(await canvas.findByText("Mirelda Fosca")).toBeVisible()
    );
  },
};

/** The title, the place's other names and the close button. */
export const Header: Story = {
  render: () => (
    <PlacePopoverHeader
      title="Marca di Brina"
      aliases={"La Brina\nMarca Bianca"}
      onClose={fn()}
    />
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("Noto anche come: La Brina, Marca Bianca")
    ).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Chiudi" })).toBeVisible();
  },
};
