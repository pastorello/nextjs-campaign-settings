"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { daylightPeriodOf } from "@/app/lib/calendar/daylightPeriodOf";
import { formatWorldDate } from "@/app/lib/calendar/formatWorldDate";
import { Dialog } from "@/app/components/overlays/Dialog";
import TodayPanel, { TodayPanelProps } from "./TodayPanel";
import { Button } from "@/app/components/buttons/Button";

/**
 * The campaign page's current day (SPEC-036 §5.1): a card that shows the
 * date at a glance — day and month large, then weekday, year, hour and
 * light — and opens `TodayPanel` in a modal to move time and set the
 * climate. With no current day set, the card says so and the modal opens
 * on the date input.
 */
export default function TodayWidget(props: TodayPanelProps) {
  const t = useTranslations("calendar.today");
  const [isOpen, setIsOpen] = useState(false);
  const { currentDay, currentHour } = props.today;
  const date =
    currentDay === null
      ? null
      : formatWorldDate(currentDay, currentHour, props.displaySystem);

  return (
    <section
      className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-rule bg-surface-raised p-4"
      data-testid="today-widget"
    >
      <div>
        <h2 className="font-display text-sm tracking-[.12em] text-ink-muted uppercase">
          {t("card.title")}
        </h2>
        {date === null || currentDay === null ? (
          <p className="text-sm text-ink-muted">{t("card.unset")}</p>
        ) : (
          <>
            <p className="font-display text-2xl font-bold text-ink">
              <span className="text-accent">{date.day}</span> {date.month}
            </p>
            <p className="text-sm text-ink-muted">
              {date.weekday}, {date.year}
              {date.hour !== null && currentHour !== null && (
                <>
                  {" · "}
                  {date.hour} ·{" "}
                  {t(`light.${daylightPeriodOf(currentDay, currentHour)}`)}
                </>
              )}
            </p>
          </>
        )}
      </div>
      <Button variant="secondary" onClick={() => setIsOpen(true)}>
        {t("card.openButton")}
      </Button>
      {isOpen && (
        <Dialog title={t("title")} onClose={() => setIsOpen(false)}>
          <TodayPanel {...props} />
        </Dialog>
      )}
    </section>
  );
}
