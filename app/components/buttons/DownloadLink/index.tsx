import clsx from "clsx";
import type { ComponentProps } from "react";

import { buttonClasses, type ButtonLook } from "../partials/buttonClasses";

export interface DownloadLinkProps
  extends Omit<ComponentProps<"a">, "download">, ButtonLook {
  href: string;
}

/** A file download that looks like a `Button`; never prefetched. */
export function DownloadLink({
  variant,
  size,
  isFullWidth,
  className,
  ...props
}: DownloadLinkProps) {
  return (
    <a
      {...props}
      download
      className={clsx(buttonClasses({ variant, size, isFullWidth }), className)}
    />
  );
}
