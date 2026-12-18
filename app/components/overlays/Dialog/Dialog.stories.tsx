import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { Button } from "@/app/components/buttons/Button";

import { Dialog } from ".";

function DialogDemo({ size }: { size: "sm" | "md" }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setIsOpen(true)}>Apri</Button>
      {isOpen && (
        <Dialog
          title="Elimina incantesimo"
          description="L'incantesimo sparisce da ogni lista."
          size={size}
          onClose={() => setIsOpen(false)}
        >
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setIsOpen(false)}>
              Annulla
            </Button>
            <Button variant="danger" onClick={() => setIsOpen(false)}>
              Elimina
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}

const meta = {
  component: DialogDemo,
  args: { size: "md" },
} satisfies Meta<typeof DialogDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OpenAndClose: Story = {
  play: async ({ canvas }) => {
    const opener = canvas.getByRole("button", { name: "Apri" });
    await userEvent.click(opener);
    const page = within(document.body);
    const dialog = page.getByRole("dialog", { name: "Elimina incantesimo" });
    await expect(dialog).toBeVisible();
    // user-event's keys are synthetic, and a synthetic Esc is no close
    // request; dispatch the request itself (E2E presses the real key).
    dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
    await waitFor(() =>
      expect(page.queryByRole("dialog")).not.toBeInTheDocument()
    );
    await expect(opener).toHaveFocus();
  },
};

export const Small: Story = { args: { size: "sm" } };
