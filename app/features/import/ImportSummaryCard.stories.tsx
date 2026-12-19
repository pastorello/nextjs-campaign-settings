import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import ImportSummaryCard from "./ImportSummaryCard";
import { domainLabels, summary } from "./importStoryFixtures";

const meta = {
  component: ImportSummaryCard,
  args: { summary, domainLabels, isDone: false },
} satisfies Meta<typeof ImportSummaryCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DryRun: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "Cosa verrà creato" })
    ).toBeVisible();
    // A domain with no records is not listed.
    await expect(canvas.queryByText("Incantesimi")).toBeNull();
    await expect(canvas.getByRole("cell", { name: "25" })).toBeVisible();
  },
};

export const Done: Story = {
  args: { isDone: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "Importazione completata." })
    ).toBeVisible();
  },
};
