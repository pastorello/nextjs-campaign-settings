import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, mocked, waitFor } from "storybook/test";

import pinRecord from "@/app/lib/data/pins/pinRecord";
import unpinRecord from "@/app/lib/data/pins/unpinRecord";
import PageType from "@/app/lib/definitions/types/PageType";
import PinToggle from "./PinToggle";

/**
 * The pin toggle on a list row (SPEC-040 §5.2): an outline pin, or a filled
 * one in the accent once pinned. It acts at once; the icon is the feedback.
 */
const meta = {
  component: PinToggle,
  args: {
    system: "dnd5e",
    domain: PageType.Spell,
    recordId: 7,
    name: "Palla di fuoco",
    pinned: false,
    full: false,
  },
  beforeEach: () => {
    mocked(pinRecord).mockResolvedValue({ ok: true });
    mocked(unpinRecord).mockResolvedValue({ ok: true });
  },
} satisfies Meta<typeof PinToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unpinned: Story = {
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole("button", {
      name: "Fissa «Palla di fuoco» nel riferimento rapido",
    });
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(toggle);
    await waitFor(() =>
      expect(pinRecord).toHaveBeenCalledWith("dnd5e", PageType.Spell, 7)
    );
  },
};

export const Pinned: Story = {
  args: { pinned: true },
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole("button", {
      name: "Togli «Palla di fuoco» dal riferimento rapido",
    });
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(toggle);
    await waitFor(() =>
      expect(unpinRecord).toHaveBeenCalledWith("dnd5e", PageType.Spell, 7)
    );
  },
};

/** At the cap: focusable, inert, and the tooltip says why (§5.4). */
export const ListFull: Story = {
  args: { full: true },
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole("button", {
      name: "Fissa «Palla di fuoco» nel riferimento rapido",
    });
    await expect(toggle).toHaveAttribute("aria-disabled", "true");
    await expect(toggle).toHaveAttribute(
      "title",
      expect.stringContaining("pieno (30 elementi)")
    );
    await userEvent.click(toggle);
    await expect(pinRecord).not.toHaveBeenCalled();
  },
};
