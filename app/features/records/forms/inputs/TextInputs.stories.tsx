import { Field } from "@headlessui/react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import type MetaValue from "@/app/lib/definitions/types/MetaValue";
import FormLabel from "./FormLabel";
import TextareaInput from "./TextareaInput";
import TextInput from "./TextInput";

/**
 * The plain text controls the metadata layer renders for `ControlType.Text`
 * and `ControlType.Textarea`. Controlled: the form owns the value.
 */
const meta = {
  component: TextInput,
  subcomponents: { TextareaInput, FormLabel },
  args: {
    label: "Nome",
    value: "",
    onChange: fn(),
    placeholder: "Lama di brina",
  },
} satisfies Meta<typeof TextInput>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Wires the controlled value to local state, so typing shows. */
function Stateful(props: React.ComponentProps<typeof TextInput>) {
  const [value, setValue] = useState<MetaValue>(props.value);
  return (
    <TextInput
      {...props}
      value={value}
      onChange={(next) => {
        setValue(next);
        props.onChange(next);
      }}
    />
  );
}

export const Text: Story = {
  render: (args) => <Stateful {...args} />,
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByRole("textbox", { name: "Nome" });
    await userEvent.type(input, "Lanterna");
    await expect(input).toHaveValue("Lanterna");
    await expect(args.onChange).toHaveBeenLastCalledWith("Lanterna");
  },
};

export const Filled: Story = { args: { value: "Lama di brina" } };

export const WithError: Story = {
  args: { label: "Nome", error: "Il nome è obbligatorio." },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Nome" });
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(input).toHaveAccessibleDescription("Il nome è obbligatorio.");
  },
};

export const Password: Story = {
  args: {
    label: "Password",
    inputType: "password",
    autoComplete: "current-password",
    placeholder: "",
  },
};

export const Textarea: Story = {
  render: (args) => (
    <TextareaInput
      label="Note"
      value="Un velo di ghiaccio ricopre l'arma."
      onChange={args.onChange}
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Note" })).toHaveValue(
      "Un velo di ghiaccio ricopre l'arma."
    );
  },
};

export const TallTextarea: Story = {
  render: (args) => (
    <TextareaInput label="Note" value="" isTall onChange={args.onChange} />
  ),
};

/** The search-aliases box (SPEC-041): one name per line, with help text. */
export const TextareaWithHelp: Story = {
  render: (args) => (
    <TextareaInput
      label="Altri nomi"
      value={"Fireball\nBoule de feu"}
      placeholder="Un nome per riga"
      help="Nomi alternativi con cui cercare questo elemento, uno per riga."
      onChange={args.onChange}
    />
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("textbox", { name: "Altri nomi" })
    ).toHaveAccessibleDescription(
      "Nomi alternativi con cui cercare questo elemento, uno per riga."
    );
  },
};

/** Headless UI's `Label`: it must sit in the `Field` it labels. */
export const Label: Story = {
  render: () => (
    <Field>
      <FormLabel label="Livello" />
    </Field>
  ),
};
