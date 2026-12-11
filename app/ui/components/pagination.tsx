"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import Link from "next/link";
import { useTranslations } from "next-intl";
import generatePagination from "@/app/lib/utils/data/generatePagination";
import { usePathname, useSearchParams } from "next/navigation";

export default function Pagination({ totalPages }: { totalPages: number }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentPage = Number(searchParams.get("page")) || 1;

  const createPageURL = (pageNumber: number | string) => {
    const params = new URLSearchParams(searchParams);
    params.set("page", pageNumber.toString());
    return `${pathname}?${params.toString()}`;
  };

  // SPEC-037 §5.6: one page has nowhere to go, so no pager at all.
  if (totalPages <= 1) return null;

  const allPages = generatePagination(currentPage, totalPages);

  return (
    <>
      <div className="inline-flex">
        <PaginationArrow
          direction="left"
          href={createPageURL(currentPage - 1)}
          isDisabled={currentPage <= 1}
        />

        <div className="flex -space-x-px">
          {allPages.map((page, index) => {
            let position: "first" | "last" | "single" | "middle" | undefined;

            if (index === 0) position = "first";
            if (index === allPages.length - 1) position = "last";
            if (allPages.length === 1) position = "single";
            if (page === "...") position = "middle";

            return (
              <PaginationNumber
                key={`${page}-${index}`}
                href={createPageURL(page)}
                page={page}
                position={position}
                isActive={currentPage === page}
              />
            );
          })}
        </div>

        <PaginationArrow
          direction="right"
          href={createPageURL(currentPage + 1)}
          isDisabled={currentPage >= totalPages}
        />
      </div>
    </>
  );
}

function PaginationNumber({
  page,
  href,
  isActive,
  position,
}: {
  page: number | string;
  href: string;
  position?: "first" | "last" | "middle" | "single" | undefined;
  isActive: boolean;
}) {
  const t = useTranslations("common.pagination");
  const className = clsx(
    "flex h-10 w-10 items-center justify-center border border-rule-strong",
    {
      "rounded-l-md": position === "first" || position === "single",
      "rounded-r-md": position === "last" || position === "single",
      "z-10 border-accent bg-accent text-on-accent": isActive,
      "bg-surface-raised text-ink hover:bg-surface-alt":
        !isActive && position !== "middle",
      "bg-surface-raised text-ink-muted": position === "middle",
    }
  );

  return isActive || position === "middle" ? (
    <div className={className} aria-current={isActive ? "page" : undefined}>
      {page}
    </div>
  ) : (
    <Link
      href={href}
      className={className}
      aria-label={t("page", { number: page })}
    >
      {page}
    </Link>
  );
}

function PaginationArrow({
  href,
  direction,
  isDisabled,
}: {
  href: string;
  direction: "left" | "right";
  isDisabled?: boolean;
}) {
  const t = useTranslations("common.pagination");
  const className = clsx(
    "flex h-10 w-10 items-center justify-center rounded-md border border-rule-strong bg-surface-raised",
    {
      "pointer-events-none text-rule": isDisabled,
      "text-ink hover:bg-surface-alt": !isDisabled,
      "mr-2 md:mr-4": direction === "left",
      "ml-2 md:ml-4": direction === "right",
    }
  );

  const icon =
    direction === "left" ? (
      <ArrowLeftIcon className="w-4" aria-hidden="true" />
    ) : (
      <ArrowRightIcon className="w-4" aria-hidden="true" />
    );

  // Icon-only, so the link needs a name of its own (TD-15).
  const label = direction === "left" ? t("previous") : t("next");

  return isDisabled ? (
    <div className={className} aria-hidden="true">
      {icon}
    </div>
  ) : (
    <Link className={className} href={href} aria-label={label}>
      {icon}
    </Link>
  );
}
