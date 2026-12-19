"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

import { Eyebrow } from "@/app/components/typography/Eyebrow";
import Ornament from "@/app/components/typography/Ornament";
import { daylightPeriodOf } from "@/app/lib/calendar/daylightPeriodOf";
import { formatWorldDate } from "@/app/lib/calendar/formatWorldDate";
import { moonPhaseOf } from "@/app/lib/calendar/moonPhaseOf";
import { seasonOf } from "@/app/lib/calendar/seasonOf";
import { zodiacSignOf } from "@/app/lib/calendar/zodiacSignOf";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import { MOON_GLYPHS, ZODIAC_GLYPHS } from "./calendarGlyphs";

/**
 * The current day at a glance (SPEC-036): the date first and largest, the
 * hour and its light, then the season, the moon and the zodiac sign.
 */
export default function TodaySummary({
  currentDay,
  currentHour,
  isUnderground,
  displaySystem,
  moonReferenceDay,
}: {
  currentDay: number;
  currentHour: number | null;
  isUnderground: boolean;
  displaySystem: DateSystem;
  moonReferenceDay: number | null;
}) {
  const t = useTranslations("calendar.today");
  const date = formatWorldDate(currentDay, currentHour, displaySystem);
  return (
    <>
      <header className="text-center" data-testid="today-date">
        <p className="font-display text-sm tracking-[.12em] text-ink-muted uppercase">
          {date.weekday}
        </p>
        <p className="font-display text-6xl leading-none font-bold text-accent">
          {date.day}
        </p>
        <p className="mt-1 font-display text-xl text-ink">
          {date.month} {date.year}
        </p>
        <Ornament className="mx-auto mt-2" />
        <p
          className="mt-2 font-display text-2xl text-ink"
          data-testid="today-hour"
        >
          {date.hour ?? t("hourUnset")}
          {currentHour !== null && (
            <span
              className="ml-2 text-lg text-ink-muted"
              data-testid="today-light"
            >
              · {t(`light.${daylightPeriodOf(currentDay, currentHour)}`)}
            </span>
          )}
        </p>
        {currentHour === null && (
          <p className="text-sm text-ink-muted">{t("light.noHour")}</p>
        )}
        {isUnderground && (
          <p className="text-sm text-ink-muted italic">
            {t("light.underground")}
          </p>
        )}
      </header>
      <TodaySky currentDay={currentDay} moonReferenceDay={moonReferenceDay} />
    </>
  );
}

function TodaySky({
  currentDay,
  moonReferenceDay,
}: {
  currentDay: number;
  moonReferenceDay: number | null;
}) {
  const t = useTranslations("calendar.today");
  const tRoot = useTranslations();
  const sign = zodiacSignOf(currentDay);
  return (
    <dl
      className="grid grid-cols-1 gap-x-4 gap-y-3 rounded-md text-center sm:grid-cols-3 border border-rule bg-surface-alt p-3 text-sm"
      data-testid="today-sky"
    >
      <SkyFact label={t("season.label")}>
        {t(`season.${seasonOf(currentDay)}`)}
      </SkyFact>
      <SkyFact label={t("moon.label")}>
        <MoonFact day={currentDay} reference={moonReferenceDay} />
      </SkyFact>
      <SkyFact label={t("zodiac.label")}>
        <span aria-hidden="true" className="mr-1">
          {ZODIAC_GLYPHS[sign]}
        </span>
        {tRoot(`calendar.zodiacSigns.${sign}`)}
      </SkyFact>
    </dl>
  );
}

function SkyFact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <Eyebrow as="dt">{label}</Eyebrow>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}

function MoonFact({
  day,
  reference,
}: {
  day: number;
  reference: number | null;
}) {
  const t = useTranslations("calendar");
  const phase = moonPhaseOf(day, reference);
  if (phase === null) {
    return <span className="text-ink-muted">{t("today.moon.notSet")}</span>;
  }
  return (
    <>
      <span aria-hidden="true" className="mr-1">
        {MOON_GLYPHS[phase]}
      </span>
      {t(`moonPhases.${phase}`)}
    </>
  );
}
