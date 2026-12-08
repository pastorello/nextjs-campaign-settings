import { displayFont } from "@/app/ui/fonts";
import clsx from "clsx";
import Ornament from "./Ornament";

const PageTitle = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  return (
    <div
      className={clsx("flex w-full items-center justify-between", className)}
    >
      <div className="flex flex-col gap-2">
        <h1
          className={`${displayFont.className} text-3xl leading-tight font-bold text-ink`}
        >
          {children}
        </h1>
        <Ornament />
      </div>
    </div>
  );
};

export default PageTitle;
