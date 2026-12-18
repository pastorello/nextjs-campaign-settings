import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ButtonLink } from ".";

const meta = {
  component: ButtonLink,
  args: { href: "/dashboard/dnd5e/spells/new", children: "Nuovo incantesimo" },
} satisfies Meta<typeof ButtonLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};

export const Ghost: Story = {
  args: { variant: "ghost", children: "Indietro" },
};
