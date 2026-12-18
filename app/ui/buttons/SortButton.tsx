import { useTranslations } from "next-intl";
import { Button } from "@/app/components/buttons/Button";
import Icon from "../components/Icon";
import IconType from "./BaseButton/IconType";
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
  const sortIcon = !isActive
    ? IconType.chevronUpDown
    : sortOrder === SortOrder.asc
      ? IconType.chevronUp
      : IconType.chevronDown;

  return (
    // Icon-only: without a name a screen reader hears "button" once per
    // column heading and nothing more (TD-15).
    <Button
      onClick={onClick}
      aria-label={t("ariaLabel", { field: label.toLowerCase() })}
      variant="neutral"
      size="icon"
    >
      <Icon iconType={sortIcon} />
    </Button>
  );
};

export default SortButton;
