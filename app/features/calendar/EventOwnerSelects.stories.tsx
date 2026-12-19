import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { ownerOptions } from "@/.storybook/fixtures/calendar";
import EventOwnerSelects, { NO_OWNER } from "./EventOwnerSelects";

/** The adventure and scene a campaign event names. */
const meta = {
  component: EventOwnerSelects,
  args: {
    ownerOptions,
    adventureId: NO_OWNER,
    sceneId: NO_OWNER,
    onChange: fn(),
  },
} satisfies Meta<typeof EventOwnerSelects>;

export default meta;
type Story = StoryObj<typeof meta>;

/** No adventure chosen: each scene is labelled with its adventure. */
export const NoAdventure: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("option", {
        name: "Il Passo Spezzato · Il ponte di corda",
      })
    ).toBeInTheDocument();
  },
};

export const SceneInAdventure: Story = {
  args: { adventureId: 5, sceneId: 7 },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("option", { name: "Il ponte di corda" })
    ).toBeInTheDocument();
  },
};
