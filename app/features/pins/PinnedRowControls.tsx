"use client";

import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { useContext } from "react";
import { useTranslations } from "next-intl";

import PIN_RECORD_DOMAIN from "@/app/lib/config/pins/pinRecordDomain";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import type PinnableDomain from "@/app/lib/definitions/types/PinnableDomain";
import recordHref from "@/app/lib/utils/search/recordHref";
import { Link } from "@/i18n/navigation";

import PinToggle from "./PinToggle";
import QuickReferenceClose from "./QuickReferenceClose";
import { Button } from "@/app/components/buttons/Button";

/**
 * A pinned row's own controls in the quick-reference panel (SPEC-040
 * §5.2–§5.3), drawn where the list page's row draws its pin toggle: the
 * record's domain as a small label, "Sposta in alto" / "Sposta in basso"
 * (the first row has no "up", the last no "down"), "Apri nell'elenco", which
 * navigates and closes the panel, and the pin toggle, pressed, to unpin.
 */
export default function PinnedRowControls({
  system,
  domain,
  recordId,
  name,
  isFirst,
  isLast,
  onMove,
}: {
  system: GameSystem;
  domain: PinnableDomain;
  recordId: number;
  /** The record's name, for the controls' accessible names. */
  name: string;
  isFirst: boolean;
  isLast: boolean;
  /** Moves the row by one place: -1 up, 1 down. */
  onMove: (delta: -1 | 1) => void;
}) {
  const t = useTranslations();
  const close = useContext(QuickReferenceClose);
  const recordDomain = PIN_RECORD_DOMAIN[domain];

  return (
    // Its own line under the name, beside the row's chevron (a 2.5rem
    // button after a 1rem gap): the panel is too narrow for both on one.
    <div className="flex grow basis-[calc(100%-3.5rem)] flex-wrap items-center gap-1">
      <span
        data-testid="pinned-domain"
        className="mr-1 rounded border border-rule px-1.5 text-sm tracking-wide text-ink-muted uppercase"
      >
        {t(`${recordDomain}.page.itemSingular`)}
      </span>
      {!isFirst && (
        <Button
          onClick={() => onMove(-1)}
          variant="secondary"
          aria-label={t("quickReference.panel.moveUp", { name })}
          size="icon"
        >
          <ChevronUpIcon className="size-7" />
        </Button>
      )}
      {!isLast && (
        <Button
          onClick={() => onMove(1)}
          variant="secondary"
          aria-label={t("quickReference.panel.moveDown", { name })}
          size="icon"
        >
          <ChevronDownIcon className="size-7" />
        </Button>
      )}
      <Link
        href={recordHref(system, recordDomain, { id: recordId, name })}
        onClick={close}
        aria-label={t("quickReference.panel.openInListLabel", { name })}
        className="rounded p-2 text-sm text-ink underline underline-offset-2 hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
      >
        {t("quickReference.panel.openInList")}
      </Link>
      <PinToggle
        system={system}
        domain={domain}
        recordId={recordId}
        isPinned
        isFull={false}
      />
    </div>
  );
}
