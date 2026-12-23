import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, mocked, waitFor } from "storybook/test";

import startCampaignPreview from "@/app/lib/auth/startCampaignPreview";
import ViewAsPlayersButton from "./ViewAsPlayersButton";

/** Opens the app as a campaign's players see it (SPEC-045). */
const meta = {
  component: ViewAsPlayersButton,
  args: { campaignId: 1 },
} satisfies Meta<typeof ViewAsPlayersButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  beforeEach: () => {
    mocked(startCampaignPreview).mockResolvedValue({ ok: false });
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Vedi come i giocatori" })
    );
    await waitFor(() =>
      expect(startCampaignPreview).toHaveBeenCalledWith({ campaignId: 1 })
    );
  },
};

export const Disabled: Story = { args: { disabled: true } };
