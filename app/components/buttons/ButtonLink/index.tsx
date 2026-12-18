import clsx from "clsx";
import Link from "next/link";
import type { ComponentProps } from "react";

import { buttonClasses, type ButtonLook } from "../partials/buttonClasses";

export type ButtonLinkProps = ComponentProps<typeof Link> & ButtonLook;

/** Navigation that looks like a `Button`. */
export function ButtonLink({
  variant,
  size,
  isFullWidth,
  className,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      {...props}
      className={clsx(buttonClasses({ variant, size, isFullWidth }), className)}
    />
  );
}
