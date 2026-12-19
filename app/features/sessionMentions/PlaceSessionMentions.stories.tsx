import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, mocked } from "storybook/test";

import fetchPlaceSessionMentions from "@/app/lib/data/campaigns/fetchPlaceSessionMentions";
import { sessionMentions } from "@/.storybook/fixtures/sessionMentions";
import PlaceSessionMentions from "./PlaceSessionMentions";

/**
 * A place's "Citato nelle sessioni" in its map popover (SPEC-039 T4),
 * loaded through a Server Action when the popover opens.
 */
const meta = {
  component: PlaceSessionMentions,
  args: { zoneId: 2 },
} satisfies Meta<typeof PlaceSessionMentions>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Mentioned: Story = {
  beforeEach: () => {
    mocked(fetchPlaceSessionMentions).mockResolvedValue({
      mentions: sessionMentions,
      reader: "dm",
    });
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("link", { name: "Sessione 4" })
    ).toBeVisible();
    await expect(fetchPlaceSessionMentions).toHaveBeenCalledWith(2, "dnd5e");
  },
};

/** No entry links to the place: nothing at all. */
export const NoMentions: Story = {
  beforeEach: () => {
    mocked(fetchPlaceSessionMentions).mockResolvedValue({
      mentions: [],
      reader: "dm",
    });
  },
  play: async ({ canvas }) => {
    await expect(fetchPlaceSessionMentions).toHaveBeenCalled();
    await expect(canvas.queryByTestId("session-mentions")).toBeNull();
  },
};
