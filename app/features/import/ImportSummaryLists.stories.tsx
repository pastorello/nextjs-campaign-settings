import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import ImportSummaryLists from "./ImportSummaryLists";
import { domainLabels, summary } from "./importStoryFixtures";

const meta = {
  component: ImportSummaryLists,
  args: { summary, domainLabels, isDone: false },
} satisfies Meta<typeof ImportSummaryLists>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BeforeImport: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Aldo il Mercante")).toBeVisible();
    await expect(
      canvas.getByRole("heading", {
        name: "Immagini che non verranno importate",
      })
    ).toBeVisible();
  },
};

export const AfterImport: Story = {
  args: { isDone: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("Aldo il Mercante")).toBeNull();
    await expect(
      canvas.getByRole("heading", {
        name: "Questi file non sono stati importati:",
      })
    ).toBeVisible();
  },
};
