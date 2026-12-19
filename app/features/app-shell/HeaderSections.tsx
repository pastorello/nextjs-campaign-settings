"use client";

import clsx from "clsx";
import { useTranslations } from "next-intl";

import { dashboardPath } from "@/i18n/dashboardPath";
import { Link } from "@/i18n/navigation";

import useNavLocation from "./useNavLocation";

/**
 * The header's first row of links (SPEC-037 §5.1): one per section, each
 * opening the section's first page. The current section is filled
 * parchment, so it does not rely on a shade of red alone.
 */
export default function HeaderSections({ isPlayer }: { isPlayer: boolean }) {
  const t = useTranslations("common.nav");
  const { system, sections, location } = useNavLocation(isPlayer);

  return (
    <nav aria-label={t("mainLabel")} className="flex flex-wrap gap-1">
      {sections.map((section) => {
        const current = location?.section === section.key;
        const first = section.items[0];
        if (!first) return null;
        return (
          <Link
            key={section.key}
            href={dashboardPath(system, first.href)}
            aria-current={current ? "true" : undefined}
            className={clsx(
              "inline-flex min-h-10 items-center rounded-md px-3 font-display text-sm font-semibold tracking-wide whitespace-nowrap",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-accent",
              current
                ? "bg-surface-raised text-accent"
                : "text-on-accent hover:bg-accent-strong"
            )}
          >
            {t(`sections.${section.key}`)}
          </Link>
        );
      })}
    </nav>
  );
}
