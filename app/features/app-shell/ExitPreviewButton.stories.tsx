import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, mocked, waitFor } from "storybook/test";

import endCampaignPreview from "@/app/lib/auth/endCampaignPreview";
import ExitPreviewButton from "./ExitPreviewButton";

/** Leaves the DM's preview of a campaign (SPEC-045): on the bar and the 403 page. */
const meta = {
  component: ExitPreviewButton,
} satisfies Meta<typeof ExitPreviewButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  beforeEach: () => {
    mocked(endCampaignPreview).mockResolvedValue(undefined);
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Esci dall'anteprima" })
    );
    await waitFor(() => expect(endCampaignPreview).toHaveBeenCalled());
  },
};
