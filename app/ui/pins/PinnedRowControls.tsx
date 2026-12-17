"use client";

import { useContext } from "react";
import { useTranslations } from "next-intl";

import PIN_RECORD_DOMAIN from "@/app/lib/config/pins/pinRecordDomain";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import type PinnableDomain from "@/app/lib/definitions/types/PinnableDomain";
import recordHref from "@/app/lib/utils/search/recordHref";
import { Link } from "@/i18n/navigation";

import BaseButton from "../buttons/BaseButton";
import ButtonSize from "../buttons/BaseButton/ButtonSize";
import ButtonVariant from "../buttons/BaseButton/ButtonVariant";
import IconType from "../buttons/BaseButton/IconType";
import PinToggle from "./PinToggle";
import QuickReferenceClose from "./QuickReferenceClose";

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
  first,
  last,
  onMove,
}: {
  system: GameSystem;
  domain: PinnableDomain;
  recordId: number;
  /** The record's name, for the controls' accessible names. */
  name: string;
  first: boolean;
  last: boolean;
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
      {!first && (
        <BaseButton
          onClick={() => onMove(-1)}
          size={ButtonSize.small}
          variant={ButtonVariant.secondary}
          icon={IconType.chevronUp}
          ariaLabel={t("quickReference.panel.moveUp", { name })}
        />
      )}
      {!last && (
        <BaseButton
          onClick={() => onMove(1)}
          size={ButtonSize.small}
          variant={ButtonVariant.secondary}
          icon={IconType.chevronDown}
          ariaLabel={t("quickReference.panel.moveDown", { name })}
        />
      )}
      <Link
        href={recordHref(system, recordDomain, { id: recordId, name })}
        onClick={close}
        aria-label={t("quickReference.panel.openInListLabel", { name })}
        className="rounded px-2 py-2 text-sm text-ink underline underline-offset-2 hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
      >
        {t("quickReference.panel.openInList")}
      </Link>
      <PinToggle
        system={system}
        domain={domain}
        recordId={recordId}
        pinned
        full={false}
      />
    </div>
  );
}
