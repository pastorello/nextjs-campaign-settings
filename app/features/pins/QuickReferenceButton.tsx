"use client";

import { Pin } from "lucide-react";
import { useTranslations } from "next-intl";

import { QUICK_REFERENCE_KEY } from "@/app/lib/utils/keyboard/isQuickReferenceKey";

/** The header's pin button, with the pin count as its badge. */
export default function QuickReferenceButton({
  count,
  isOpen,
  onOpen,
}: {
  count: number;
  isOpen: boolean;
  onOpen: () => void;
}) {
  const t = useTranslations("quickReference.panel");
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={t("open", { count })}
      aria-keyshortcuts={QUICK_REFERENCE_KEY}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      title={t("title")}
      data-testid="quick-reference-button"
      className="relative grid size-11 shrink-0 place-items-center rounded-md text-on-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-accent"
    >
      <Pin aria-hidden="true" className="size-6" />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-0.5 right-0.5 min-w-5 rounded-full bg-surface-raised px-1 text-center text-sm/5 font-bold text-accent"
        >
          {count}
        </span>
      )}
    </button>
  );
}
