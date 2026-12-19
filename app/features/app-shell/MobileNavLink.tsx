"use client";

import clsx from "clsx";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";

/** One drawer link, named by its `common.nav` key; the current page stands out. */
export default function MobileNavLink({
  navKey,
  href,
  isCurrent,
}: {
  navKey: string;
  href: string;
  isCurrent: boolean;
}) {
  const t = useTranslations("common.nav");
  return (
    <Link
      href={href}
      aria-current={isCurrent ? "page" : undefined}
      className={clsx(
        "flex min-h-11 items-center rounded-md px-3 text-lg focus-visible:outline-2 focus-visible:outline-focus",
        isCurrent
          ? "bg-surface-raised font-semibold text-accent"
          : "text-ink hover:text-accent"
      )}
    >
      {t(navKey)}
    </Link>
  );
}
