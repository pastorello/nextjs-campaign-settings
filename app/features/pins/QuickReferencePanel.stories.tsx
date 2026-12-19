import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, mocked, screen } from "storybook/test";

import { dm, dmSession } from "@/.storybook/fixtures/viewers";
import { frostBlade } from "@/.storybook/fixtures/spells";
import { auth } from "@/auth";
import getViewer from "@/app/lib/auth/getViewer";
import fetchLivePins from "@/app/lib/data/pins/fetchLivePins";
import fetchRecordLinkTargets from "@/app/lib/data/richText/fetchRecordLinkTargets";
import { fetchFilteredSpells } from "@/app/lib/data/spells/fetchFilteredSpells";
import PageType from "@/app/lib/definitions/types/PageType";
import QuickReferencePanel from "./QuickReferencePanel";

/**
 * The quick-reference panel's server half (SPEC-040 §5.3): reads the DM's
 * pins with their records and hands them to the drawer. An async Server
 * Component; the stories open the drawer to read it.
 */
const meta = {
  component: QuickReferencePanel,
  args: { system: "dnd5e" },
  decorators: [
    (Story) => (
      <div className="bg-accent p-2">
        <Story />
      </div>
    ),
  ],
  beforeEach: () => {
    mocked(auth).mockResolvedValue(dmSession);
    mocked(getViewer).mockResolvedValue(dm);
    mocked(fetchRecordLinkTargets).mockResolvedValue({});
  },
} satisfies Meta<typeof QuickReferencePanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OnePin: Story = {
  beforeEach: () => {
    mocked(fetchLivePins).mockResolvedValue([
      {
        id: "pin-1",
        domain: PageType.Spell,
        recordId: frostBlade.id,
        position: 1,
        name: frostBlade.name,
      },
    ]);
    mocked(fetchFilteredSpells).mockResolvedValue([frostBlade]);
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", {
        name: "Riferimento rapido, 1 elemento fissato",
      })
    );
    await expect(
      await screen.findByRole("heading", { level: 3, name: frostBlade.name })
    ).toBeVisible();
  },
};

/** No pins: the design system's empty state says how to pin. */
export const Empty: Story = {
  beforeEach: () => {
    mocked(fetchLivePins).mockResolvedValue([]);
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Riferimento rapido" })
    );
    await expect(await screen.findByText("Niente di fissato")).toBeVisible();
  },
};
