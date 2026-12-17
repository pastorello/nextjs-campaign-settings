import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import PageType from "@/app/lib/definitions/types/PageType";
import LibraryRow from "../components/LibraryRow";
import PinsProvider from "./PinsProvider";

/**
 * A DM's list (SPEC-040 T3): every row given a `pin` draws its toggle
 * before the chevron, pressed when the record is pinned.
 */
const meta = {
  component: PinsProvider,
  args: {
    system: "dnd5e",
    keys: ["spells:7"],
    full: false,
    children: (
      <div className="w-[720px]">
        <LibraryRow
          name="Palla di fuoco"
          pin={{ domain: PageType.Spell, id: 7 }}
        >
          <p>Una sfera di fuoco.</p>
        </LibraryRow>
        <LibraryRow name="Luce" pin={{ domain: PageType.Spell, id: 8 }}>
          <p>Un oggetto brilla.</p>
        </LibraryRow>
      </div>
    ),
  },
} satisfies Meta<typeof PinsProvider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OneOfTwoPinned: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", {
        name: "Togli «Palla di fuoco» dal riferimento rapido",
      })
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      canvas.getByRole("button", {
        name: "Fissa «Luce» nel riferimento rapido",
      })
    ).toHaveAttribute("aria-pressed", "false");
  },
};

/** At the cap: the unpinned row cannot be pinned, the pinned one unpinned. */
export const Full: Story = {
  args: { full: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", {
        name: "Fissa «Luce» nel riferimento rapido",
      })
    ).toHaveAttribute("aria-disabled", "true");
    await expect(
      canvas.getByRole("button", {
        name: "Togli «Palla di fuoco» dal riferimento rapido",
      })
    ).not.toHaveAttribute("aria-disabled");
  },
};
