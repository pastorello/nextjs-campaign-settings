import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AtSignIcon } from "lucide-react";
import { expect } from "storybook/test";

import LoginField from "./LoginField";

const meta = {
  component: LoginField,
  args: {
    id: "email",
    type: "email",
    label: "Email",
    placeholder: "nome@esempio.it",
    Icon: AtSignIcon,
  },
} satisfies Meta<typeof LoginField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText("Email");
    await expect(input).toHaveAttribute("name", "email");
    await expect(input).toBeRequired();
  },
};
