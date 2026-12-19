import { useTranslations } from "next-intl";
import { Button } from "@/app/components/buttons/Button";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  ChevronsUpDownIcon,
} from "lucide-react";
import SortOrder from "@/app/lib/definitions/types/SortOrder";

interface SortButtonProps {
  sortOrder: SortOrder;
  onClick: () => void;
  isActive: boolean;
  /** The column this sorts, so the control can name itself. */
  label: string;
}

const SortButton = ({
  sortOrder,
  onClick,
  isActive,
  label,
}: SortButtonProps) => {
  const t = useTranslations("common.sort");
  const SortIcon = !isActive
    ? ChevronsUpDownIcon
    : sortOrder === SortOrder.asc
      ? ChevronUpIcon
      : ChevronDownIcon;

  return (
    // Icon-only: without a name a screen reader hears "button" once per
    // column heading and nothing more (TD-15).
    <Button
      onClick={onClick}
      aria-label={t("ariaLabel", { field: label.toLowerCase() })}
      variant="neutral"
      size="icon"
    >
      <SortIcon className="size-7" />
    </Button>
  );
};

export default SortButton;
