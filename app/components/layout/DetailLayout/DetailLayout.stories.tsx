import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import DataCard from "@/app/components/cards/DataCard";
import DetailLayout from "./.";

/**
 * A record page with its data in a side column (SPEC-037 §5.7); below `lg`
 * the column comes first.
 */
const meta = {
  component: DetailLayout,
  args: {
    asideLabel: "Scheda della classe",
    aside: (
      <DataCard
        title="Scheda della classe"
        entries={[{ label: "Evasione", value: 9, figure: true }]}
      />
    ),
    children: (
      <p>
        Una frase che riassume la classe: com’è al tavolo, cosa sa fare, perché
        sceglierla.
      </p>
    ),
  },
} satisfies Meta<typeof DetailLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("complementary", { name: "Scheda della classe" })
    ).toBeVisible();
    await expect(canvas.getByText(/riassume la classe/)).toBeVisible();
  },
};
