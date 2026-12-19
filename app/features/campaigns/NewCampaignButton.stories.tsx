import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, mocked, screen, waitFor } from "storybook/test";

import createCampaign from "@/app/lib/data/campaigns/createCampaign";
import NewCampaignButton from "./NewCampaignButton";

/** "Nuova campagna": the create form, in a dialog (SPEC-038 T4). */
const meta = {
  component: NewCampaignButton,
} satisfies Meta<typeof NewCampaignButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Nuova campagna" })
    ).toBeVisible();
    await expect(screen.queryByRole("dialog")).toBeNull();
  },
};

export const CreateInDialog: Story = {
  beforeEach: () => {
    mocked(createCampaign).mockResolvedValue({ ok: true, id: 9 });
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Nuova campagna" })
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Nuova campagna",
    });
    await expect(dialog).toBeVisible();
    await userEvent.type(
      screen.getByRole("textbox", { name: "Titolo" }),
      "Le Maree di Ossa"
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Crea campagna" })
    );
    await waitFor(() =>
      expect(createCampaign).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Le Maree di Ossa" })
      )
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};
