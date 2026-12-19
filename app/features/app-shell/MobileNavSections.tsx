"use client";

import { useTranslations } from "next-intl";

import type GameSystem from "@/app/lib/definitions/GameSystem";
import { dashboardPath } from "@/i18n/dashboardPath";
import type { NavSection } from "./navSections";
import MobileNavLink from "./MobileNavLink";

/** Every section and its pages, each section a named group. */
export default function MobileNavSections({
  sections,
  system,
  currentItemKey,
}: {
  sections: readonly NavSection[];
  system: GameSystem;
  currentItemKey: string | undefined;
}) {
  const t = useTranslations("common.nav");
  return (
    <nav aria-label={t("mainLabel")} className="flex flex-col">
      {sections.map((section) => (
        <div
          key={section.key}
          role="group"
          aria-labelledby={`menu-${section.key}`}
        >
          <p
            id={`menu-${section.key}`}
            className="px-3 pt-3 pb-1 font-display text-sm font-semibold tracking-widest text-ink-muted uppercase"
          >
            {t(`sections.${section.key}`)}
          </p>
          {section.items.map((item) => (
            <MobileNavLink
              key={item.key}
              navKey={item.key}
              href={dashboardPath(system, item.href)}
              isCurrent={currentItemKey === item.key}
            />
          ))}
        </div>
      ))}
    </nav>
  );
}
