import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { sessionMentions } from "@/.storybook/fixtures/sessionMentions";
import recordLinkKey from "@/app/lib/utils/richText/recordLinkKey";
import SessionMentions from "./SessionMentions";
import SessionMentionsProvider from "./SessionMentionsProvider";

/**
 * "Citato nelle sessioni" (SPEC-039 §5.3, T4): under a record's card, the
 * diary entries that link to it, newest first. What it lists comes from the
 * page's `SessionMentionsProvider`.
 */
const meta = {
  component: SessionMentions,
  args: { domain: "npc", id: 4 },
  decorators: [
    (Story, { parameters }) => (
      <SessionMentionsProvider
        mentions={{
          [recordLinkKey("npc", 4)]: sessionMentions,
        }}
        reader={(parameters["reader"] as "dm" | "player" | undefined) ?? "dm"}
      >
        <Story />
      </SessionMentionsProvider>
    ),
  ],
} satisfies Meta<typeof SessionMentions>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The DM's: each entry opens on its campaign's "Note" tab. */
export const ForTheDm: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "Citato nelle sessioni" })
    ).toBeVisible();
    const links = canvas.getAllByRole("link");
    await expect(links.map((link) => link.textContent)).toEqual([
      "Sessione 4",
      "Sessione 3",
    ]);
    await expect(links[0]).toHaveAttribute(
      "href",
      expect.stringContaining(
        "/dnd5e/campaign/1?tab=notes&note=12#session-note-12"
      )
    );
    await expect(canvas.getAllByText(/La caduta di Kang/)).toHaveLength(2);
  },
};

/** A player's: each entry opens on their "Diario". */
export const ForAPlayer: Story = {
  parameters: { reader: "player" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Sessione 4" })
    ).toHaveAttribute(
      "href",
      expect.stringContaining("/dnd5e/diary?note=12#session-note-12")
    );
  },
};

/** A record no entry links to: no block at all, not an empty state. */
export const NoMentions: Story = {
  args: { id: 5 },
  play: async ({ canvas }) => {
    await expect(canvas.queryByTestId("session-mentions")).toBeNull();
  },
};
