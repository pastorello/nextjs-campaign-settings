"use client";

import clsx from "clsx";
import { LoaderCircle } from "lucide-react";
import type { ComponentProps, MouseEvent } from "react";

import { buttonClasses, type ButtonLook } from "../partials/buttonClasses";

export interface ButtonProps
  extends Omit<ComponentProps<"button">, "type">, ButtonLook {
  type?: "button" | "submit" | undefined;
  /** Busy: stays focusable, announces `aria-busy` and ignores activation. */
  isPending?: boolean | undefined;
}

export function Button({
  variant,
  size,
  isFullWidth,
  isPending = false,
  type = "button",
  className,
  onClick,
  children,
  ...props
}: ButtonProps) {
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (isPending) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  return (
    <button
      {...props}
      type={type === "submit" ? "submit" : "button"}
      aria-busy={isPending || undefined}
      aria-disabled={isPending || props["aria-disabled"] || undefined}
      onClick={handleClick}
      className={clsx(buttonClasses({ variant, size, isFullWidth }), className)}
    >
      {isPending && (
        <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
      )}
      {children}
    </button>
  );
}
