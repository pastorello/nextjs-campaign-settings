import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import OwnPasswordForm from "./OwnPasswordForm";

const meta = { component: OwnPasswordForm } satisfies Meta<
  typeof OwnPasswordForm
>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("Password attuale")).toHaveAttribute(
      "autocomplete",
      "current-password"
    );
    await expect(canvas.getByLabelText("Nuova password")).toHaveAttribute(
      "autocomplete",
      "new-password"
    );
    await expect(
      canvas.getByRole("button", { name: "Cambia la password" })
    ).toBeVisible();
  },
};
