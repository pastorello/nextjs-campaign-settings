import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { FormActions } from "@/app/components/forms/FormActions";
import { useRecordFormHandlers } from "../forms/RecordFormHandlers";

import { NewRecordPage } from ".";

function DemoForm() {
  const handlers = useRecordFormHandlers();
  return (
    <FormActions
      submitLabel="Crea incantesimo"
      cancelLabel="Annulla"
      cancelHref={handlers?.cancelHref}
      onSubmit={() => handlers?.onSaveFinished({ id: 1 })}
    />
  );
}

const meta = {
  component: NewRecordPage,
  args: { listPath: "/admin/spells", children: <DemoForm /> },
} satisfies Meta<typeof NewRecordPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Annulla" })).toHaveAttribute(
      "href",
      expect.stringMatching(/\/admin\/spells$/)
    );
  },
};
