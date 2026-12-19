import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";

import { Button } from "@/app/components/buttons/Button";

export interface MoveButtonsProps {
  moveUpLabel: string;
  moveDownLabel: string;
  isFirst: boolean;
  isLast: boolean;
  onMove: (direction: -1 | 1) => void;
}

/** Up and down icon buttons that move a row within an ordered list. */
export function MoveButtons({
  moveUpLabel,
  moveDownLabel,
  isFirst,
  isLast,
  onMove,
}: MoveButtonsProps) {
  return (
    <>
      <Button
        onClick={() => onMove(-1)}
        variant="secondary"
        aria-label={moveUpLabel}
        disabled={isFirst}
        size="icon"
      >
        <ChevronUpIcon className="size-7" />
      </Button>
      <Button
        onClick={() => onMove(1)}
        variant="secondary"
        aria-label={moveDownLabel}
        disabled={isLast}
        size="icon"
      >
        <ChevronDownIcon className="size-7" />
      </Button>
    </>
  );
}
