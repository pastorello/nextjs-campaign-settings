import { useState, type DragEvent } from "react";

/** Drag-over state and the handlers that hand a dropped file over. */
export default function useFileDrop(
  onFile: (file: File) => void,
  isBusy: boolean
) {
  const [isDragOver, setIsDragOver] = useState(false);
  const dropHandlers = {
    onDragOver: (event: DragEvent<HTMLElement>) => {
      event.preventDefault();
      setIsDragOver(true);
    },
    onDragLeave: () => setIsDragOver(false),
    onDrop: (event: DragEvent<HTMLElement>) => {
      event.preventDefault();
      setIsDragOver(false);
      const file = event.dataTransfer.files[0];
      if (file && !isBusy) onFile(file);
    },
  };
  return { isDragOver, dropHandlers };
}
