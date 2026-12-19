import { ChevronDownIcon } from "lucide-react";
import {
  Disclosure,
  DisclosureButton,
  DisclosurePanel,
} from "@headlessui/react";
import { useContext, type ReactNode } from "react";
import { useTranslations } from "next-intl";

import type RecordImageKeys from "@/app/lib/definitions/interfaces/images/RecordImageKeys";
import RecordThumbnail from "@/app/components/images/RecordThumbnail";
import SessionMentions from "@/app/features/sessionMentions/SessionMentions";
import type RecordLinkDomain from "@/app/lib/definitions/types/RecordLinkDomain";
import type PinnableDomain from "@/app/lib/definitions/types/PinnableDomain";
import PinsContext from "@/app/features/pins/PinsContext";
import AlsoKnownAs from "./AlsoKnownAs";

interface LibraryRowProps {
  /** The record's name, drawn in Cinzel; also the thumbnail's alt text. */
  name: string;
  /** Drawn after the name inside the heading — a spell's "(rituale)". */
  nameSuffix?: ReactNode;
  /** The record's image; its absence draws the placeholder. */
  image?: RecordImageKeys | null | undefined;
  /**
   * Replaces the thumbnail in the 48px slot, for a domain whose records have
   * no image: a spell's level. Wrapped around the thumbnail for a deity's
   * portrait border, which is why it receives it.
   */
  leading?: (thumbnail: ReactNode) => ReactNode;
  /** One line under the name, in muted ink. */
  subtitle?: ReactNode;
  /** Right-aligned beside the name; hidden on a phone, where it would wrap. */
  meta?: ReactNode;
  /**
   * Controls of their own — a link, an "assign a place" button — drawn after
   * the row's button, never inside it: an `<a>` or a `<button>` inside a
   * `<button>` is invalid HTML and its click would toggle the row too.
   */
  actions?: ReactNode;
  /**
   * The record's other names (SPEC-041 §5.2), drawn as the card's first line
   * — "Noto anche come: …" — and nothing when there are none. Left out by a
   * row whose card draws them under its own title (a Daggerheart stat block).
   */
  aliases?: string | null | undefined;
  /** The record's card, shown when the row is expanded. */
  children: ReactNode;
  /**
   * The record, for its "Citato nelle sessioni" block under the card
   * (SPEC-039 T4); absent for a domain a diary entry cannot link to.
   */
  record?: { domain: RecordLinkDomain; id: number } | undefined;
  /**
   * The record as a pin target (SPEC-040 T3): its row draws a pin toggle
   * before the chevron when the page mounted a `PinsProvider` — a DM's list
   * of a pinnable domain — and nothing otherwise.
   */
  pin?: { domain: PinnableDomain; id: number } | undefined;
  headingLevel?: "h2" | "h3";
  "data-testid"?: string;
}

/** The row's own controls, with the pin toggle last when pins are mounted. */
function useRowControls(
  actions: ReactNode,
  pin: LibraryRowProps["pin"]
): ReactNode {
  const renderPin = useContext(PinsContext);
  if (!pin || !renderPin) return actions;
  return (
    <>
      {actions}
      {renderPin(pin.domain, pin.id)}
    </>
  );
}

/**
 * The one compendium row (SPEC-038 T3): a 48px image or the domain's
 * placeholder, the name left-aligned with a subtitle under it, the metadata
 * right-aligned, and a chevron that expands the record's card below. Every
 * public list's row view draws it, so a spell, an item and a deity scan the
 * same way. Which fields are the subtitle and the metadata is the domain's
 * choice, read from its own `PageMeta`s by the caller.
 *
 * The thumbnail sits beside the button, not inside it, so its alt text
 * never joins the button's accessible name (SPEC-020 T4).
 *
 * It lays itself out by its own width, not the viewport's (a container
 * query): the same row sits in a list page and in the 28rem quick-reference
 * panel (SPEC-040 §5.3), where its controls wrap under the name and the
 * metadata is left to the card, as on a phone.
 */
export default function LibraryRow({
  name,
  nameSuffix,
  image,
  leading,
  subtitle,
  meta,
  actions,
  aliases,
  children,
  record,
  pin,
  headingLevel: Heading = "h3",
  "data-testid": testId = "library-row",
}: LibraryRowProps) {
  const t = useTranslations();
  const controls = useRowControls(actions, pin);
  const thumbnail = <RecordThumbnail image={image} name={name} size="row" />;
  const icon = (
    <ChevronDownIcon className="size-7 transition-transform group-data-open:rotate-180" />
  );
  const chevron = (
    <span className="flex size-10 shrink-0 items-center justify-center">
      {icon}
    </span>
  );

  return (
    <Disclosure
      as="div"
      data-testid={testId}
      className="@container my-2 w-full rounded-lg border border-rule bg-surface-raised text-sm text-ink"
    >
      <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 @2xl:flex-nowrap">
        <div className="flex size-12 shrink-0 items-center justify-center">
          {leading ? leading(thumbnail) : thumbnail}
        </div>
        <DisclosureButton className="group flex min-w-0 flex-1 items-center gap-4 text-left">
          <span className="min-w-0 flex-1">
            <Heading className="font-display text-lg font-bold">
              {name}
              {nameSuffix}
            </Heading>
            {subtitle !== undefined && subtitle !== null && (
              <span className="block text-ink-muted">{subtitle}</span>
            )}
          </span>
          {meta !== undefined && meta !== null && (
            <span className="hidden shrink-0 text-right @lg:block">{meta}</span>
          )}
          {controls === undefined && chevron}
        </DisclosureButton>
        {controls !== undefined && (
          <>
            {controls}
            <DisclosureButton
              className="group flex size-10 shrink-0 items-center justify-center"
              aria-label={t("common.card.toggleDetails")}
            >
              {icon}
            </DisclosureButton>
          </>
        )}
      </div>
      <DisclosurePanel className="border-t border-rule px-4 py-3">
        <AlsoKnownAs
          aliases={aliases}
          className="pb-2 text-sm text-ink-muted"
        />
        {children}
        {record && (
          <SessionMentions
            domain={record.domain}
            id={record.id}
            headingLevel={Heading === "h2" ? "h3" : "h4"}
          />
        )}
      </DisclosurePanel>
    </Disclosure>
  );
}
