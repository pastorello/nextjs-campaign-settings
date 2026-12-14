import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import DataCard from "./DataCard";

/**
 * A record's key data in the side column (SPEC-037 §5.7): figures side by
 * side, the rest stacked; an entry without a value is left out.
 */
const meta = {
  component: DataCard,
  args: {
    title: "Scheda della classe",
    entries: [
      { label: "Evasione", value: 9, figure: true },
      { label: "Punti ferita", value: 6, figure: true },
      { label: "Domini", value: "Arcano, Selva" },
      { label: "Origine", value: "Homebrew" },
      { label: "Oggetti di classe", value: null },
    ],
  },
} satisfies Meta<typeof DataCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { level: 2, name: "Scheda della classe" })
    ).toBeVisible();
    await expect(canvas.getByText("9")).toBeVisible();
    await expect(canvas.getByText("Homebrew")).toBeVisible();
    await expect(canvas.queryByText("Oggetti di classe")).toBeNull();
  },
};
