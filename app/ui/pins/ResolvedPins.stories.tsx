import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, mocked } from "storybook/test";

import { auth } from "@/auth";
import getViewer from "@/app/lib/auth/getViewer";
import fetchLivePins from "@/app/lib/data/pins/fetchLivePins";
import PageType from "@/app/lib/definitions/types/PageType";
import { dm, player } from "@/.storybook/fixtures/viewers";
import LibraryRow from "../components/LibraryRow";
import ResolvedPins from "./ResolvedPins";

/**
 * The server half of a list's pin toggles (SPEC-040 T3): a DM's list of a
 * pinnable domain reads its pins; a player's reads none and shows no toggle.
 * An async Server Component.
 */
const meta = {
  component: ResolvedPins,
  args: {
    domain: PageType.Spell,
    system: "dnd5e",
    children: (
      <div className="w-[720px]">
        <LibraryRow
          name="Palla di fuoco"
          pin={{ domain: PageType.Spell, id: 7 }}
        >
          <p>Una sfera di fuoco.</p>
        </LibraryRow>
      </div>
    ),
  },
  beforeEach: () => {
    // `fetchPinnedKeys` checks the session through `requireDm`.
    mocked(auth).mockResolvedValue({
      user: { id: "dm-1", name: "dm", role: "dm" },
      expires: "2099-01-01T00:00:00.000Z",
    } as never);
    mocked(getViewer).mockResolvedValue(dm);
    mocked(fetchLivePins).mockResolvedValue([
      {
        id: "pin-1",
        domain: PageType.Spell,
        recordId: 7,
        position: 1,
        name: "Palla di fuoco",
      },
    ]);
  },
} satisfies Meta<typeof ResolvedPins>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ForTheDm: Story = {
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("button", {
        name: "Togli «Palla di fuoco» dal riferimento rapido",
      })
    ).toHaveAttribute("aria-pressed", "true");
  },
};

export const ForAPlayer: Story = {
  beforeEach: () => {
    mocked(getViewer).mockResolvedValue(player);
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", { name: "Palla di fuoco" })
    ).toBeVisible();
    await expect(canvas.queryByTestId("pin-toggle")).toBeNull();
  },
};
