import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import PreviewBar from "./PreviewBar";

/** The bar above the header while a DM previews a campaign (SPEC-045 §5). */
const meta = {
  component: PreviewBar,
  args: {
    campaign: { id: 1, title: "La caduta di Kang", system: "dnd5e" },
  },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof PreviewBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(
        "Stai vedendo l'app come i giocatori di «La caduta di Kang»"
      )
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Esci dall'anteprima" })
    ).toBeVisible();
  },
};

/** A long title wraps, and the exit stays on screen. */
export const LongTitle: Story = {
  args: {
    campaign: {
      id: 1,
      title:
        "Le cronache del regno perduto di Hellshgaz e dei suoi ultimi custodi, parte seconda",
      system: "dnd5e",
    },
  },
  globals: { viewport: { value: "mobile1" } },
};
