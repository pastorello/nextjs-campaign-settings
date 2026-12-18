import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { DownloadLink } from ".";

const meta = {
  component: DownloadLink,
  args: {
    href: "/api/export?locale=it",
    variant: "secondary",
    children: "Esporta",
  },
} satisfies Meta<typeof DownloadLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Secondary: Story = {};
