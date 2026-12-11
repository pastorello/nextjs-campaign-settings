"use client";

import clsx from "clsx";
import { useTranslations } from "next-intl";

import { dashboardPath } from "@/i18n/dashboardPath";
import { Link } from "@/i18n/navigation";

import useNavLocation from "./useNavLocation";

/**
 * The header's second row (SPEC-037 §5.1): the pages of the current
 * section, the current one underlined and heavier. Empty on a page no
 * section holds (search, credits, the own account).
 */
export default function SectionItems({ player }: { player: boolean }) {
  const t = useTranslations("common.nav");
  const { system, sections, location } = useNavLocation(player);
  const section = sections.find((s) => s.key === location?.section);
  if (!section) return null;

  return (
    <nav
      aria-label={t("sectionItems", {
        section: t(`sections.${section.key}`),
      })}
      className="flex flex-wrap items-center gap-1 px-4 md:px-8"
    >
      {section.items.map((item) => {
        const current = location?.item.key === item.key;
        return (
          <Link
            key={item.key}
            href={dashboardPath(system, item.href)}
            aria-current={current ? "page" : undefined}
            className={clsx(
              "inline-flex min-h-11 items-center border-b-[3px] px-3 text-base",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
              current
                ? "border-accent font-semibold text-accent"
                : "border-transparent text-ink hover:text-accent"
            )}
          >
            {t(item.key)}
          </Link>
        );
      })}
    </nav>
  );
}
