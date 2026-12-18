import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { FormActions } from ".";

const meta = {
  component: FormActions,
  args: {
    submitLabel: "Salva",
    cancelLabel: "Annulla",
    onCancel: fn(),
    onSubmit: fn(),
  },
} satisfies Meta<typeof FormActions>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Salva" }));
    await expect(args.onSubmit).toHaveBeenCalled();
  },
};

export const Pending: Story = { args: { isPending: true } };

export const SubmitDisabled: Story = { args: { isSubmitDisabled: true } };

export const Destructive: Story = {
  args: { submitLabel: "Elimina", isDestructive: true },
};

export const LongLabels: Story = {
  args: {
    submitLabel: "Salva e torna all'avventura",
    cancelLabel: "Annulla le modifiche",
  },
};

export const CancelAsLink: Story = {
  args: { cancelHref: "/spells" },
};
