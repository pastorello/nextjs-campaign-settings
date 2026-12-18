import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import { Field } from "../Field";

import { Select } from ".";

const SCHOOLS = [
  { value: "abjuration", label: "Abiurazione" },
  { value: "evocation", label: "Evocazione" },
  { value: "illusion", label: "Illusione" },
];

function SchoolField({
  initial,
  error,
  disabled,
  onChange,
}: {
  initial: string | null;
  error?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  const [value, setValue] = useState(initial);
  return (
    <Field label="Scuola" error={error}>
      {(control) => (
        <Select
          {...control}
          options={SCHOOLS}
          value={value}
          placeholder="Scegli…"
          disabled={disabled}
          onChange={(next) => {
            setValue(next);
            onChange(next);
          }}
        />
      )}
    </Field>
  );
}

const meta = {
  component: SchoolField,
  args: { initial: null, onChange: fn() },
} satisfies Meta<typeof SchoolField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const select = canvas.getByRole("combobox", { name: "Scuola" });
    await expect(select).toHaveDisplayValue("Scegli…");
    await userEvent.selectOptions(select, "Evocazione");
    await expect(args.onChange).toHaveBeenCalledWith("evocation");
    await expect(select).toHaveDisplayValue("Evocazione");
  },
};

export const Chosen: Story = { args: { initial: "illusion" } };

export const WithError: Story = {
  args: { error: "Scegli una scuola." },
};

export const Disabled: Story = {
  args: { initial: "evocation", disabled: true },
};
