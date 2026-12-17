import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, mocked, waitFor } from "storybook/test";

import updateCampaignNotes from "@/app/lib/data/campaigns/updateCampaignNotes";
import CampaignNotes from "./CampaignNotes";

/** The campaign's own notes, the DM's scratchpad (SPEC-039 §5.1). */
const meta = {
  component: CampaignNotes,
  args: {
    campaignId: 1,
    notes:
      "<h2>Fili aperti</h2><ul><li>Chi ha pagato la <strong>Mano Nera</strong>?</li><li>Il debito di Mira con la gilda</li></ul>",
  },
} satisfies Meta<typeof CampaignNotes>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Mano Nera").tagName).toBe("STRONG");
    await expect(
      canvas.getByRole("button", { name: "Modifica" })
    ).toBeVisible();
  },
};

export const Empty: Story = {
  args: { notes: null },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Nessuna nota")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Modifica" })
    ).toBeVisible();
  },
};

export const Editing: Story = {
  beforeEach: () => {
    mocked(updateCampaignNotes).mockResolvedValue({ ok: true });
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Modifica" }));
    await expect(canvas.getByRole("button", { name: "Salva" })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Salva" }));
    await waitFor(() =>
      expect(updateCampaignNotes).toHaveBeenCalledWith(
        expect.objectContaining({ campaignId: 1 })
      )
    );
  },
};
