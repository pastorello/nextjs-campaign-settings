"use client";

import { useState, type ReactNode } from "react";

import { Button } from "@/app/components/buttons/Button";
import { Dialog } from "@/app/components/overlays/Dialog";
import { RecordFormHandlersProvider } from "../forms/RecordFormHandlers";

export interface EditRecordDialogProps {
  triggerLabel: string;
  /** Names the trigger when its label reads the same on every row. */
  ariaLabel?: string | undefined;
  title: string;
  /** The record's form; cancelling or saving it closes the dialog. */
  children: ReactNode;
}

export function EditRecordDialog({
  triggerLabel,
  ariaLabel,
  title,
  children,
}: EditRecordDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <>
      <Button
        variant="secondary"
        aria-label={ariaLabel}
        onClick={() => setIsOpen(true)}
      >
        {triggerLabel}
      </Button>
      {isOpen && (
        <Dialog title={title} onClose={close}>
          <RecordFormHandlersProvider
            value={{ onCancel: close, onSaveFinished: close }}
          >
            {children}
          </RecordFormHandlersProvider>
        </Dialog>
      )}
    </>
  );
}
