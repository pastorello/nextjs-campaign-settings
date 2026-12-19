import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import OwnNameForm from "./OwnNameForm";

const meta = {
  component: OwnNameForm,
  args: { name: "Mirela", email: "mirela@example.test" },
} satisfies Meta<typeof OwnNameForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Nome" })).toHaveValue(
      "Mirela"
    );
    await expect(canvas.getByText(/mirela@example.test/)).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Salva il nome" })
    ).toBeVisible();
  },
};
