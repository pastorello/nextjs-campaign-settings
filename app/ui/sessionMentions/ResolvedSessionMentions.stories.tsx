import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, mocked } from "storybook/test";

import getViewer from "@/app/lib/auth/getViewer";
import fetchSessionMentions from "@/app/lib/data/campaigns/fetchSessionMentions";
import recordLinkKey from "@/app/lib/utils/richText/recordLinkKey";
import { dm } from "@/.storybook/fixtures/viewers";
import { sessionMentions } from "@/.storybook/fixtures/sessionMentions";
import ResolvedSessionMentions from "./ResolvedSessionMentions";
import SessionMentions from "./SessionMentions";

/**
 * The server half of "Citato nelle sessioni" (SPEC-039 T4): one read for
 * every record the page shows. An async Server Component.
 */
const meta = {
  component: ResolvedSessionMentions,
  args: {
    system: "dnd5e",
    records: [{ domain: "npc", id: 4 }],
    children: <SessionMentions domain="npc" id={4} />,
  },
  beforeEach: () => {
    // `getVisibilityScope` asks who is reading.
    mocked(getViewer).mockResolvedValue(dm);
  },
} satisfies Meta<typeof ResolvedSessionMentions>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Mentioned: Story = {
  beforeEach: () => {
    mocked(fetchSessionMentions).mockResolvedValue({
      [recordLinkKey("npc", 4)]: sessionMentions,
    });
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("link", { name: "Sessione 4" })
    ).toBeVisible();
  },
};
