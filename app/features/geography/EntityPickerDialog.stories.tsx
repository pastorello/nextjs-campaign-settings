import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, mocked, screen, userEvent } from "storybook/test";

import fetchLinkableEntities from "@/app/lib/data/maps/fetchLinkableEntities";
import EntityPickerDialog from "./EntityPickerDialog";

/** Kind, then character: the first step of attaching from the map. */
const meta = {
  component: EntityPickerDialog,
  args: { onPick: fn(), onCancel: fn() },
  beforeEach: () => {
    mocked(fetchLinkableEntities).mockResolvedValue([
      { id: 11, name: "Mirelda Fosca" },
    ]);
  },
} satisfies Meta<typeof EntityPickerDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Pick: Story = {
  play: async ({ args }) => {
    await screen.findByRole("dialog");
    const type = screen.getByRole("combobox", { name: "Tipo di personaggio" });
    // The kit's `Select`, with its 44px touch target (TD-169).
    await expect(type.offsetHeight).toBeGreaterThanOrEqual(44);
    await userEvent.selectOptions(type, "npc");
    await screen.findByRole("option", { name: "Mirelda Fosca" });
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Personaggio" }),
      "11"
    );
    await expect(args.onPick).toHaveBeenCalledWith("npc", {
      id: 11,
      name: "Mirelda Fosca",
    });
  },
};
