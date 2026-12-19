import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import { marcaDiBrina } from "@/.storybook/fixtures/maps";
import WorldMapZoneEditor from "./WorldMapZoneEditor";

/** A child place's "Modifica" panel, and the outline editor's bar. */
const meta = {
  component: WorldMapZoneEditor,
  args: {
    editingZone: null,
    editingOutline: null,
    onCloseZone: fn(),
    onZoneEdited: fn(),
    armAreaRedraw: fn(),
    armOutlineEdit: fn(),
    saveOutline: fn(),
    cancelOutline: fn(),
  },
  decorators: [
    (Story) => (
      <div className="relative h-32 w-full bg-surface-sunken">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof WorldMapZoneEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EditingAPlace: Story = {
  args: { editingZone: marcaDiBrina },
  play: async () => {
    await screen.findByRole("dialog", { name: "Modifica luogo" });
    await expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue(
      marcaDiBrina.title
    );
  },
};

export const EditingAnOutline: Story = {
  args: {
    editingOutline: {
      id: marcaDiBrina.id,
      title: marcaDiBrina.title,
      footprint: {
        ring: [
          [250, 200],
          [250, 360],
          [410, 360],
        ],
      },
      centre: [marcaDiBrina.lat, marcaDiBrina.lng],
    },
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Salva contorno" })
    );
    await expect(args.saveOutline).toHaveBeenCalledOnce();
  },
};
