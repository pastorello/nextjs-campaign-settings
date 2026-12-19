import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import FormSection from ".";
import { Field } from "@/app/components/forms/Field";
import { TextInput } from "@/app/components/forms/TextInput";

/**
 * One titled card of a creation or edit form (SPEC-037 §5.5). Two columns
 * hold pairs of short fields; a child with `sm:col-span-2` takes the row.
 */
const meta = {
  component: FormSection,
  args: {
    title: "Identità",
    description: "Come i giocatori riconosceranno il personaggio.",
    columns: 2,
    children: (
      <>
        <Field label="Nome">
          {(control) => <TextInput {...control} defaultValue="Ariosto" />}
        </Field>
        <Field label="Titolo">
          {(control) => <TextInput {...control} defaultValue="Fabbro" />}
        </Field>
        <div className="sm:col-span-2">
          <Field label="Mansione">
            {(control) => <TextInput {...control} defaultValue="" />}
          </Field>
        </div>
      </>
    ),
  },
  decorators: [
    (Story) => (
      <div className="max-w-[720px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FormSection>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TwoColumns: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { level: 2, name: "Identità" })
    ).toBeInTheDocument();
  },
};

export const OneColumn: Story = {
  args: { columns: 1, description: undefined },
};
