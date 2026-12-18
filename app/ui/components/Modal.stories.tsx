import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";

import { Button } from "@/app/components/buttons/Button";
import Modal from "./Modal";

/** The app's dialog: the old API over the kit's native `Dialog` (SPEC-044 T10). */
const meta = {
  component: Modal,
  args: {
    isOpen: true,
    setIsOpen: fn(),
    title: "Elimina «Lama di brina»",
    description: "L'operazione non si può annullare.",
    children: <p>Il contenuto della finestra.</p>,
  },
  argTypes: { size: { control: "inline-radio", options: ["small", "medium"] } },
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {
  play: async ({ args }) => {
    const dialog = await screen.findByRole("dialog");
    await expect(dialog).toHaveTextContent("Elimina «Lama di brina»");
    // user-event's keys are synthetic, and a synthetic Esc is no close
    // request; dispatch the request itself (E2E presses the real key).
    dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
    await expect(args.setIsOpen).toHaveBeenCalledWith(false);
  },
};

export const Small: Story = { args: { size: "small" } };

/** Opened and closed by its owner's state, as `EditRecordDialog` does. */
export const Controlled: Story = {
  render: function Render(args) {
    const [isOpen, setIsOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setIsOpen(true)}>Apri</Button>
        <Modal {...args} isOpen={isOpen} setIsOpen={setIsOpen} />
      </>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Apri" }));
    const dialog = await screen.findByRole("dialog");
    await expect(dialog).toBeVisible();
    // user-event's keys are synthetic, and a synthetic Esc is no close
    // request; dispatch the request itself (E2E presses the real key).
    dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};
