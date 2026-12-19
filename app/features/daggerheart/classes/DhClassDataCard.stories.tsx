import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { warderClassPage } from "@/.storybook/fixtures/daggerheart";
import DhClassDataCard from "./DhClassDataCard";

const meta = {
  component: DhClassDataCard,
  args: {
    dhClass: warderClassPage.dhClass,
    domains: warderClassPage.domains,
    system: "daggerheart",
  },
} satisfies Meta<typeof DhClassDataCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Scheda della classe")).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: warderClassPage.domains[0]!.name })
    ).toBeVisible();
  },
};
