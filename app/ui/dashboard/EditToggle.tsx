"use client";

import { CheckIcon, PencilSquareIcon } from "@heroicons/react/24/outline";
import { useTranslations } from "next-intl";

import useGameSystem from "@/app/lib/hooks/useGameSystem";
import { Link, usePathname } from "@/i18n/navigation";

import { editToggleFor } from "./navSections";
import { useReadOnlyView } from "./ReadOnlyView";

/**
 * The list page header's "Modifica" / "Fine modifica" (SPEC-037 §5.2), in
 * place of the sidebar's pencils: from a public list to its admin list and
 * back, derived from the header's section table so no page passes a prop.
 * A DM's alone: a player's view is read-only, and the server refuses the
 * admin list anyway.
 */
export default function EditToggle() {
  const t = useTranslations("common.nav");
  const system = useGameSystem();
  const pathname = usePathname();
  const readOnly = useReadOnlyView();
  const toggle = editToggleFor(system, pathname);
  if (readOnly || !toggle) return null;

  const Icon = toggle.mode === "edit" ? PencilSquareIcon : CheckIcon;
  return (
    <Link
      href={toggle.href}
      className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-md border border-rule-strong bg-surface-raised px-4 font-display text-sm font-bold tracking-wide text-ink hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <Icon aria-hidden="true" className="size-5" />
      {t(toggle.mode === "edit" ? "edit" : "doneEditing")}
    </Link>
  );
}
