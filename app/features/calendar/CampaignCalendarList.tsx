"use client";

import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { dashboardPath } from "@/i18n/dashboardPath";
import useGameSystem from "@/app/lib/hooks/useGameSystem";
import { eventTiming } from "@/app/lib/calendar/eventTiming";
import deleteCampaignEventById from "@/app/lib/data/calendar/deleteCampaignEventById";
import campaignEventOwnerMeta from "@/app/lib/config/calendarEvent/campaignEventOwnerMeta";
import CalendarEventBase from "@/app/lib/definitions/interfaces/calendar/CalendarEventBase";
import CampaignEvent from "@/app/lib/definitions/interfaces/calendar/CampaignEvent";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import EventTiming from "@/app/lib/definitions/types/EventTiming";
import EventList, { EventItemAttributes } from "./EventList";
import EventSummary, { EventBadge } from "./EventSummary";
import {
  CampaignCalendarItem,
  toCampaignCalendarItems,
} from "./campaignCalendarItems";
import CampaignEventForm, {
  CampaignEventOwnerOptions,
} from "./CampaignEventForm";

interface CampaignCalendarListProps {
  campaignId: number;
  /** The campaign's events, in order of start (`fetchCampaignEvents`). */
  events: CampaignEvent[];
  /** World history in the range shown (`fetchWorldHistoryBetween`). */
  history: CalendarEventBase[];
  /** The campaign's current day; `null` marks nothing as past. */
  today: number | null;
  systems: readonly DateSystem[];
  displaySystem: DateSystem;
  ownerOptions: CampaignEventOwnerOptions;
}

const ITEM_CLASS: Record<EventTiming | "none", string> = {
  past: "rounded-md border border-rule bg-surface-alt p-4 text-ink-muted",
  current: "rounded-md border-2 border-accent bg-surface-raised p-4",
  upcoming: "rounded-md border border-rule bg-surface-raised p-4",
  none: "rounded-md border border-rule bg-surface-raised p-4",
};

const HISTORY_CLASS =
  "rounded-md border border-dashed border-event-history bg-event-history/10 p-4";

/**
 * A campaign's calendar as a chronological list (SPEC-014 §5.5/§5.6, T6):
 * its own events — past ones dimmed, the one(s) spanning today
 * highlighted, each marked in words as well as colour — and, visually
 * distinct and read-only, the world history events of the same years
 * (§5.4). A yearly event is listed once, where it starts, and judged
 * past/current/upcoming by its occurrence on or after today.
 *
 * The list itself is `EventList`, shared with world history (T5).
 */
export default function CampaignCalendarList({
  campaignId,
  events,
  history,
  today,
  systems,
  displaySystem,
  ownerOptions,
}: CampaignCalendarListProps) {
  const t = useTranslations();
  const items = toCampaignCalendarItems(events, history);

  const timingOf = (item: CampaignCalendarItem) =>
    item.kind === "campaign"
      ? (eventTiming(item, today)?.timing ?? null)
      : null;

  function itemAttributes(item: CampaignCalendarItem): EventItemAttributes {
    if (item.kind === "history") {
      return { className: HISTORY_CLASS, testId: "calendar-history-event" };
    }
    const timing = timingOf(item);
    return {
      className: ITEM_CLASS[timing ?? "none"],
      testId: "campaign-event",
      timing: timing ?? undefined,
    };
  }

  return (
    <EventList
      events={items}
      displaySystem={displaySystem}
      // A yearly history event is listed once per year, under one id.
      itemKey={(item) => `${item.kind}-${item.id}-${item.startDay}`}
      itemAttributes={itemAttributes}
      isEditable={(item) => item.kind === "campaign"}
      addLabel={t("calendar.campaign.list.addButton")}
      emptyMessage={t("calendar.campaign.list.emptyMessage")}
      onDelete={(item) => deleteCampaignEventById(item.id)}
      renderForm={(item, close) => (
        <CampaignEventForm
          campaignId={campaignId}
          systems={systems}
          displaySystemId={displaySystem.id}
          ownerOptions={ownerOptions}
          event={item?.kind === "campaign" ? item : undefined}
          onCancel={close}
          onSaved={close}
        />
      )}
      renderDetails={(item) => (
        <EventSummary
          event={item}
          displaySystem={displaySystem}
          badges={<ItemBadge item={item} timing={timingOf(item)} />}
        >
          {item.kind === "campaign" && <EventOwnerLine event={item} />}
        </EventSummary>
      )}
    />
  );
}

function ItemBadge({
  item,
  timing,
}: {
  item: CampaignCalendarItem;
  timing: EventTiming | null;
}) {
  const t = useTranslations("calendar.campaign.list");
  if (item.kind === "history")
    return <EventBadge>{t("worldHistory")}</EventBadge>;
  if (timing === "past") return <EventBadge>{t("past")}</EventBadge>;
  if (timing === "current") return <EventBadge>{t("current")}</EventBadge>;
  return null;
}

/** The adventure an event names, linked, and its scene. */
function EventOwnerLine({ event }: { event: CampaignEvent }) {
  const t = useTranslations();
  const system = useGameSystem();
  if (event.adventure === null) return null;
  return (
    <p className="mt-1 text-sm">
      {t(campaignEventOwnerMeta.adventureId.labelKey)}
      {": "}
      <Link
        href={dashboardPath(system, `/adventure/${event.adventure.id}`)}
        className="text-accent underline"
      >
        {event.adventure.name}
      </Link>
      {event.scene !== null && (
        <>
          {" · "}
          {t(campaignEventOwnerMeta.sceneId.labelKey)}
          {": "}
          {event.scene.name}
        </>
      )}
    </p>
  );
}
