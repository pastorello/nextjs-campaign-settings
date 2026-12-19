import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Eyebrow } from ".";

const meta = {
  component: Eyebrow,
  args: { children: "Prossima sessione" },
} satisfies Meta<typeof Eyebrow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AsHeading: Story = { args: { as: "h2", children: "Giocatori" } };

export const AboveAValue: Story = {
  render: (args) => (
    <dl>
      <Eyebrow {...args} as="dt">
        Data nel mondo
      </Eyebrow>
      <dd className="text-ink">3 Brumaio 1214</dd>
    </dl>
  ),
};
