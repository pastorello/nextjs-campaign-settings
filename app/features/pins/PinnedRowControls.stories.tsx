import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, mocked, waitFor } from "storybook/test";

import unpinRecord from "@/app/lib/data/pins/unpinRecord";
import PageType from "@/app/lib/definitions/types/PageType";
import { dashboardPath } from "@/i18n/dashboardPath";
import PinnedRowControls from "./PinnedRowControls";

/**
 * A pinned row's own controls in the panel (SPEC-040 §5.2–§5.3): its
 * domain, the two order controls, "Apri nell'elenco" and the pressed pin.
 */
const meta = {
  component: PinnedRowControls,
  args: {
    system: "dnd5e",
    domain: PageType.Spell,
    recordId: 1,
    name: "Lama di brina",
    isFirst: false,
    isLast: false,
    onMove: fn(),
  },
  beforeEach: () => {
    mocked(unpinRecord).mockResolvedValue({ ok: true });
  },
} satisfies Meta<typeof PinnedRowControls>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Middle: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByTestId("pinned-domain")).toHaveTextContent(
      "incantesimo"
    );
    await userEvent.click(
      canvas.getByRole("button", { name: 'Sposta "Lama di brina" in alto' })
    );
    await expect(args.onMove).toHaveBeenCalledWith(-1);
    await userEvent.click(
      canvas.getByRole("button", { name: 'Sposta "Lama di brina" in basso' })
    );
    await expect(args.onMove).toHaveBeenCalledWith(1);
    await expect(
      canvas.getByRole("link", { name: 'Apri nell\'elenco "Lama di brina"' })
    ).toHaveAttribute(
      "href",
      expect.stringContaining(
        dashboardPath("dnd5e", "/spells?query=Lama%20di%20brina")
      )
    );
  },
};

/** The first row cannot go up, the last cannot go down. */
export const First: Story = {
  args: { isFirst: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("button", { name: /in alto/ })
    ).not.toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: /in basso/ })
    ).toBeVisible();
  },
};

export const Last: Story = {
  args: { isLast: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("button", { name: /in basso/ })
    ).not.toBeInTheDocument();
  },
};

/** The pin is pressed: pressing it unpins the record. */
export const Unpin: Story = {
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole("button", {
      name: "Togli dal riferimento rapido",
    });
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(toggle);
    await waitFor(() =>
      expect(unpinRecord).toHaveBeenCalledWith("dnd5e", PageType.Spell, 1)
    );
  },
};
