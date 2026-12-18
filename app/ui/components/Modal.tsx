import { Dispatch, ReactNode, SetStateAction } from "react";

import { Dialog } from "@/app/components/overlays/Dialog";

interface ModalProps {
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  title: string;
  description?: string;
  children: ReactNode;
  size?: string;
}

/**
 * The old Modal API over the kit's native `Dialog` (SPEC-044 T10). Call
 * sites move to `Dialog` directly and this adapter goes (Parallel Change).
 */
const Modal = ({
  isOpen,
  setIsOpen,
  title,
  description,
  children,
  size = "medium",
}: ModalProps) =>
  isOpen ? (
    <Dialog
      title={title}
      description={description}
      onClose={() => setIsOpen(false)}
      size={size === "small" ? "sm" : "md"}
    >
      {children}
    </Dialog>
  ) : null;

export default Modal;
