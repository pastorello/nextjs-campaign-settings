"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";

import { useRouter } from "@/i18n/navigation";
import { daylightPeriodOf } from "@/app/lib/calendar/daylightPeriodOf";
import { formatHour } from "@/app/lib/calendar/formatHour";
import { formatWorldDate } from "@/app/lib/calendar/formatWorldDate";
import { moonPhaseOf } from "@/app/lib/calendar/moonPhaseOf";
import { seasonOf } from "@/app/lib/calendar/seasonOf";
import { stepHour } from "@/app/lib/calendar/stepHour";
import { zodiacSignOf } from "@/app/lib/calendar/zodiacSignOf";
import campaignCalendarMeta from "@/app/lib/config/calendar/campaignCalendarMeta";
import updateCampaignToday from "@/app/lib/data/calendar/updateCampaignToday";
import CampaignToday from "@/app/lib/definitions/interfaces/calendar/CampaignToday";
import CampaignTodayPatch from "@/app/lib/definitions/interfaces/calendar/CampaignTodayPatch";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import WorldDateValue from "@/app/lib/definitions/interfaces/calendar/WorldDateValue";
import useMutationSubmit from "@/app/lib/hooks/useMutationSubmit";
import { generateWeather } from "@/app/lib/weather/generateWeather";
import {
  TEMPERATURE_BANDS,
  isTemperatureBand,
} from "@/app/lib/weather/TemperatureBand";
import {
  COMMON_ENVIRONMENTS,
  EXTREME_ENVIRONMENTS,
  isWorldEnvironment,
} from "@/app/lib/weather/WorldEnvironment";
import BaseButton from "@/app/ui/buttons/BaseButton";
import ButtonSize from "@/app/ui/buttons/BaseButton/ButtonSize";
import ButtonState from "@/app/ui/buttons/BaseButton/ButtonState";
import ButtonVariant from "@/app/ui/buttons/BaseButton/ButtonVariant";
import BespokeFormErrorSummary from "@/app/ui/forms/BespokeFormErrorSummary";
import Ornament from "@/app/ui/typography/Ornament";
import { MOON_GLYPHS, ZODIAC_GLYPHS } from "./calendarGlyphs";
import TodayWeather from "./TodayWeather";
import WorldDateInput from "./WorldDateInput";

const CONTROL_BASE =
  "h-[32px] rounded-md border border-rule-strong bg-surface-raised px-[5px] text-sm text-ink focus:outline-2 focus:outline-offset-1 focus:outline-focus";
const CONTROL_CLASS = `${CONTROL_BASE} w-full`;

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

export interface TodayPanelProps {
  campaignId: number;
  today: CampaignToday;
  systems: readonly DateSystem[];
  /** The system the viewer reads dates in. */
  displaySystem: DateSystem;
  /** The world's reference new moon; `null` = no phases shown. */
  moonReferenceDay: number | null;
}

/**
 * The campaign's current day, inside its modal (SPEC-036): the date first
 * and largest, then the hour and its light; moving an hour or a day either
 * way; the moon, the season and the zodiac sign of the day; PF2's
 * temperature and environment; and a weather description generated from
 * all of it, which the DM can re-roll. Every change is saved at once
 * (`updateCampaignToday`) and shown before the save returns.
 */
export default function TodayPanel({
  campaignId,
  today: saved,
  systems,
  displaySystem,
  moonReferenceDay,
}: TodayPanelProps) {
  const t = useTranslations("calendar.today");
  const tRoot = useTranslations();
  const router = useRouter();
  const id = useId();
  const { errors, isSaving, submit } = useMutationSubmit();
  const [today, setToday] = useState<CampaignToday>(saved);
  const [jump, setJump] = useState<WorldDateValue>({
    universalDay: saved.currentDay,
    hour: saved.currentHour,
  });
  const [jumpKey, setJumpKey] = useState(0);

  async function save(patch: CampaignTodayPatch) {
    const previous = today;
    setToday({ ...today, ...patch });
    const ok = await submit(() => updateCampaignToday(campaignId, patch));
    if (!ok) {
      setToday(previous);
      return;
    }
    router.refresh();
  }

  function moveHours(delta: number) {
    if (today.currentDay === null) return;
    const next = stepHour(today.currentDay, today.currentHour ?? 0, delta);
    if (next === null) return;
    void save({ currentDay: next.universalDay, currentHour: next.hour });
  }

  function moveDays(delta: number) {
    if (today.currentDay === null) return;
    const day = today.currentDay + delta;
    if (day < 0) return;
    void save({ currentDay: day });
  }

  function jumpTo() {
    if (jump.universalDay === null) return;
    void save({ currentDay: jump.universalDay, currentHour: jump.hour });
    setJumpKey((key) => key + 1);
  }

  const { currentDay, currentHour } = today;
  const idle = isSaving ? ButtonState.Disabled : ButtonState.Default;
  const date =
    currentDay === null
      ? null
      : formatWorldDate(currentDay, currentHour, displaySystem);
  const underground = today.environment === "underground";

  return (
    <div className="w-full space-y-5 sm:w-[34rem]" data-testid="today-panel">
      <BespokeFormErrorSummary errors={errors} meta={campaignCalendarMeta} />

      {date === null || currentDay === null ? (
        <p className="text-center text-ink-muted" data-testid="today-unset">
          {t("unset")}
        </p>
      ) : (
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
            {underground && (
              <p className="text-sm text-ink-muted italic">
                {t("light.underground")}
              </p>
            )}
          </header>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <BaseButton
              variant={ButtonVariant.secondary}
              size={ButtonSize.small}
              onClick={() => moveDays(-1)}
              buttonState={currentDay === 0 ? ButtonState.Disabled : idle}
              ariaLabel={t("previousDay")}
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">{t("previousDay")}</span>
            </BaseButton>
            <BaseButton
              variant={ButtonVariant.secondary}
              size={ButtonSize.small}
              onClick={() => moveHours(-1)}
              buttonState={
                currentDay === 0 && (currentHour ?? 0) === 0
                  ? ButtonState.Disabled
                  : idle
              }
              ariaLabel={t("previousHour")}
            >
              <Minus aria-hidden="true" className="size-4" />
            </BaseButton>
            <label htmlFor={`${id}-hour`} className="sr-only">
              {t("hour")}
            </label>
            <select
              id={`${id}-hour`}
              className={`${CONTROL_BASE} w-24`}
              value={currentHour ?? ""}
              disabled={isSaving}
              onChange={(event) =>
                void save({
                  currentHour:
                    event.target.value === ""
                      ? null
                      : Number(event.target.value),
                })
              }
            >
              <option value="">—</option>
              {HOURS.map((hour) => (
                <option key={hour} value={hour}>
                  {formatHour(hour)}
                </option>
              ))}
            </select>
            <BaseButton
              variant={ButtonVariant.secondary}
              size={ButtonSize.small}
              onClick={() => moveHours(1)}
              buttonState={idle}
              ariaLabel={t("nextHour")}
            >
              <Plus aria-hidden="true" className="size-4" />
            </BaseButton>
            <BaseButton
              variant={ButtonVariant.secondary}
              size={ButtonSize.small}
              onClick={() => moveDays(1)}
              buttonState={idle}
              ariaLabel={t("nextDay")}
            >
              <span className="hidden sm:inline">{t("nextDay")}</span>
              <ChevronRight aria-hidden="true" className="size-4" />
            </BaseButton>
          </div>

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
                {ZODIAC_GLYPHS[zodiacSignOf(currentDay)]}
              </span>
              {tRoot(`calendar.zodiacSigns.${zodiacSignOf(currentDay)}`)}
            </SkyFact>
          </dl>
        </>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${id}-temperature`}
            className="mb-1 block text-sm font-medium"
          >
            {t("temperature.label")}
          </label>
          <select
            id={`${id}-temperature`}
            className={CONTROL_CLASS}
            value={today.temperature}
            disabled={isSaving}
            onChange={(event) => {
              const value = event.target.value;
              if (isTemperatureBand(value)) void save({ temperature: value });
            }}
          >
            {TEMPERATURE_BANDS.map((band) => (
              <option key={band} value={band}>
                {t(`temperature.options.${band}`)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor={`${id}-environment`}
            className="mb-1 block text-sm font-medium"
          >
            {t("environment.label")}
          </label>
          <select
            id={`${id}-environment`}
            className={CONTROL_CLASS}
            value={today.environment}
            disabled={isSaving}
            onChange={(event) => {
              const value = event.target.value;
              if (isWorldEnvironment(value)) void save({ environment: value });
            }}
          >
            <optgroup label={t("environment.common")}>
              {COMMON_ENVIRONMENTS.map((environment) => (
                <option key={environment} value={environment}>
                  {t(`environment.options.${environment}`)}
                </option>
              ))}
            </optgroup>
            <optgroup label={t("environment.extreme")}>
              {EXTREME_ENVIRONMENTS.map((environment) => (
                <option key={environment} value={environment}>
                  {t(`environment.options.${environment}`)}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
        <p
          className="text-xs text-ink-muted sm:col-span-2"
          data-testid="today-temperature-effect"
        >
          {t(`temperature.effects.${today.temperature}`)}{" "}
          {t("temperature.humidityNote")}
        </p>
      </div>

      {currentDay !== null && (
        <section
          className="rounded-md border border-rule bg-surface p-4"
          aria-labelledby={`${id}-weather`}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3
              id={`${id}-weather`}
              className="font-display text-lg font-semibold"
            >
              {t("weather.title")}
            </h3>
            <BaseButton
              variant={ButtonVariant.secondary}
              size={ButtonSize.small}
              onClick={() => void save({ weatherSeed: today.weatherSeed + 1 })}
              buttonState={idle}
            >
              {t("weather.reroll")}
            </BaseButton>
          </div>
          <TodayWeather
            report={generateWeather({
              campaignId,
              universalDay: currentDay,
              hour: currentHour,
              environment: today.environment,
              temperature: today.temperature,
              reroll: today.weatherSeed,
            })}
          />
        </section>
      )}

      <details
        className="rounded-md border border-rule p-3"
        open={currentDay === null}
        data-testid="today-jump"
      >
        <summary className="cursor-pointer text-sm font-medium text-accent">
          {t("setDate.summary")}
        </summary>
        <div className="mt-3 space-y-3">
          <WorldDateInput
            key={jumpKey}
            legend={t("setDate.legend")}
            systems={systems}
            value={jump}
            onChange={setJump}
            initialSystemId={displaySystem.id}
          />
          <div className="flex justify-end">
            <BaseButton
              onClick={jumpTo}
              buttonState={
                isSaving
                  ? ButtonState.Loading
                  : jump.universalDay === null
                    ? ButtonState.Disabled
                    : ButtonState.Default
              }
            >
              {t("setDate.button")}
            </BaseButton>
          </div>
        </div>
      </details>
    </div>
  );
}

function SkyFact({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="font-display text-xs tracking-[.08em] text-ink-muted uppercase">
        {label}
      </dt>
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
