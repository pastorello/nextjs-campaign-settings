import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, mocked, waitFor, within } from "storybook/test";

import { pinnedEntries } from "@/.storybook/fixtures/pins";
import reorderPins from "@/app/lib/data/pins/reorderPins";
import QuickReferenceList from "./QuickReferenceList";

/**
 * The panel's list (SPEC-040 §5.2–§5.3): one list across domains, in the
 * DM's order, each row with its domain label and its controls.
 */
const meta = {
  component: QuickReferenceList,
  args: { system: "dnd5e", entries: pinnedEntries },
  decorators: [
    (Story) => (
      <div className="w-[448px]">
        <Story />
      </div>
    ),
  ],
  beforeEach: () => {
    mocked(reorderPins).mockResolvedValue({ ok: true });
  },
} satisfies Meta<typeof QuickReferenceList>;

export default meta;
type Story = StoryObj<typeof meta>;

const names = (list: HTMLElement) =>
  within(list)
    .getAllByRole("heading", { level: 3 })
    .map((heading) => heading.textContent);

export const ThreeDomains: Story = {
  play: async ({ canvas }) => {
    const list = canvas.getByRole("list", { name: "Elementi fissati" });
    await expect(names(list)).toEqual(
      pinnedEntries.map((entry) => entry.item.name)
    );
    await expect(
      canvas.getAllByTestId("pinned-domain").map((tag) => tag.textContent)
    ).toEqual(["incantesimo", "PNG", "arma"]);
  },
};

/** Moving a row down saves the whole order, shown before the answer. */
export const MoveDown: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: 'Sposta "Lama di brina" in basso' })
    );
    await waitFor(() =>
      expect(reorderPins).toHaveBeenCalledWith("dnd5e", [
        "pin-npc",
        "pin-spell",
        "pin-weapon",
      ])
    );
  },
};
