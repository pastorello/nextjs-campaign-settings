import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { TextInput } from "../TextInput";

import { Field } from ".";

const meta = {
  component: Field,
  args: {
    label: "Nome",
    children: (control) => <TextInput {...control} defaultValue="Aldric" />,
  },
} satisfies Meta<typeof Field>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithHint: Story = {
  args: { hint: "Il nome con cui lo conoscono in città." },
};

export const WithError: Story = {
  args: { error: "Il nome è obbligatorio." },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Nome" });
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(input).toHaveAccessibleDescription("Il nome è obbligatorio.");
  },
};

export const LongText: Story = {
  args: {
    label: "Nome completo, titoli e appellativi con cui è noto nei regni",
    hint: "Scrivi tutto ciò che un viandante potrebbe sentire in una locanda, anche le storpiature.",
  },
};
