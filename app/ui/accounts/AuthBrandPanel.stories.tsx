import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import AuthBrandPanel from "./AuthBrandPanel";

/**
 * The rubric tile above the login and sign-up forms, at the width those
 * pages give it (`max-w-100` less `p-4`).
 */
const meta = {
  component: AuthBrandPanel,
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <div className="w-[368px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AuthBrandPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
