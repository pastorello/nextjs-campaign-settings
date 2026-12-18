import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Tag } from ".";

const meta = {
  component: Tag,
  args: { children: "Predefinito" },
} satisfies Meta<typeof Tag>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ornament: Story = {};

export const Muted: Story = { args: { tone: "muted", children: "Universale" } };

export const Fear: Story = { args: { tone: "fear", children: "Paura" } };

export const Uppercase: Story = {
  args: { isUppercase: true, children: "Combattimento" },
};

export const AllTones: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Tag>Predefinito</Tag>
      <Tag tone="muted">Universale</Tag>
      <Tag tone="fear">Paura</Tag>
      <Tag isUppercase>Esplorazione</Tag>
    </div>
  ),
};
