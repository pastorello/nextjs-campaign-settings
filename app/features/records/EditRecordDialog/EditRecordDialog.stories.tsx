import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { Button } from "@/app/components/buttons/Button";
import { useRecordFormHandlers } from "../forms/RecordFormHandlers";

import { EditRecordDialog } from ".";

function DemoForm() {
  const handlers = useRecordFormHandlers();
  return (
    <div className="flex justify-end gap-2">
      <Button variant="ghost" onClick={handlers?.onCancel}>
        Annulla
      </Button>
      <Button onClick={() => handlers?.onSaveFinished({ id: 1 })}>Salva</Button>
    </div>
  );
}

const meta = {
  component: EditRecordDialog,
  args: {
    triggerLabel: "Modifica",
    ariaLabel: "Modifica Palla di fuoco",
    title: "Modifica incantesimo",
    children: <DemoForm />,
  },
} satisfies Meta<typeof EditRecordDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SaveCloses: Story = {
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", {
      name: "Modifica Palla di fuoco",
    });
    await userEvent.click(trigger);
    const page = within(document.body);
    const dialog = await page.findByRole("dialog", {
      name: "Modifica incantesimo",
    });
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Salva" })
    );
    await waitFor(() => expect(page.queryByRole("dialog")).toBeNull());
    await expect(trigger).toHaveFocus();
  },
};

export const CancelCloses: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Modifica Palla di fuoco" })
    );
    const page = within(document.body);
    const dialog = await page.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Annulla" })
    );
    await waitFor(() => expect(page.queryByRole("dialog")).toBeNull());
  },
};
