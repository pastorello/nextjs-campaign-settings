import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { dashboardPath } from "@/i18n/dashboardPath";
import StatBlockLinks from "./StatBlockLinks";

const meta = {
  component: StatBlockLinks,
  args: {
    links: [
      {
        id: 1,
        name: "Porto Grigio",
        href: dashboardPath("daggerheart", "/geography?place=1"),
      },
      {
        id: 2,
        name: "Scogliera",
        href: dashboardPath("daggerheart", "/geography?place=2"),
      },
    ],
  },
} satisfies Meta<typeof StatBlockLinks>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("link")).toHaveLength(2);
  },
};
