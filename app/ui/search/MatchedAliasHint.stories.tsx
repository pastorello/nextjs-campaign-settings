import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import MatchedAliasHint from "./MatchedAliasHint";

/** The alias a search result was found by, beside its name (SPEC-041 T4). */
const meta = {
  component: MatchedAliasHint,
  args: { alias: "Fireball" },
} satisfies Meta<typeof MatchedAliasHint>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Fireball")).toBeVisible();
    await expect(canvas.getByTestId("search-result-alias")).toHaveTextContent(
      /Fireball/
    );
  },
};
