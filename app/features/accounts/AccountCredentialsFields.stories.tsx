import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import AccountCredentialsFields, {
  EMPTY_CREDENTIALS,
} from "./AccountCredentialsFields";

const meta = {
  component: AccountCredentialsFields,
  args: {
    value: EMPTY_CREDENTIALS,
    onChange: fn(),
    labels: { name: "Nome", email: "Email", password: "Password" },
    emailAutoComplete: "email",
  },
} satisfies Meta<typeof AccountCredentialsFields>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByLabelText("Password")).toHaveAttribute(
      "autocomplete",
      "new-password"
    );
    await userEvent.type(canvas.getByLabelText("Nome"), "T");
    await expect(args.onChange).toHaveBeenCalledWith({
      ...EMPTY_CREDENTIALS,
      name: "T",
    });
  },
};
