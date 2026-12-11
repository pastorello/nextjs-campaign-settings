import { displayFont } from "@/app/ui/fonts";
import clsx from "clsx";
import Ornament from "./Ornament";

const PageHeader = ({
  children,
  className,
  actions,
}: {
  children: React.ReactNode;
  className?: string;
  /** Shown at the title's right, such as SPEC-037's "Modifica". */
  actions?: React.ReactNode;
}) => {
  return (
    <div
      className={clsx(
        "flex w-full items-center justify-between gap-4",
        className
      )}
    >
      <div className="flex flex-col gap-2">
        <h1
          className={`${displayFont.className} text-3xl leading-tight font-bold text-ink`}
        >
          {children}
        </h1>
        <Ornament />
      </div>
      {actions}
    </div>
  );
};

export default PageHeader;
