import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import AlsoKnownAs from "./AlsoKnownAs";

/** A record's other names under its title (SPEC-041 T5). */
const meta = {
  component: AlsoKnownAs,
  args: { aliases: "Fireball\nBoule de feu" },
} satisfies Meta<typeof AlsoKnownAs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("also-known-as")).toHaveTextContent(
      /Fireball, Boule de feu/
    );
  },
};

/** No aliases: nothing is drawn, not an empty label. */
export const NoAliases: Story = {
  args: { aliases: null },
  play: async ({ canvas }) => {
    await expect(canvas.queryByTestId("also-known-as")).toBeNull();
  },
};
