"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@/app/components/buttons/Button";
import CampaignToday from "@/app/lib/definitions/interfaces/calendar/CampaignToday";
import CampaignTodayPatch from "@/app/lib/definitions/interfaces/calendar/CampaignTodayPatch";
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
import Select from "@/app/features/records/forms/inputs/Select";
import TodayWeather from "./TodayWeather";

/**
 * PF2's temperature and environment for the day, and the weather generated
 * from them, which the DM can re-roll (SPEC-036).
 */
export default function TodayConditions({
  campaignId,
  today,
  isSaving,
  onSave,
}: {
  campaignId: number;
  today: CampaignToday;
  isSaving: boolean;
  onSave: (patch: CampaignTodayPatch) => void;
}) {
  const t = useTranslations("calendar.today");
  const environmentOptions = (environments: readonly string[]) =>
    environments.map((environment) => ({
      value: environment,
      label: t(`environment.options.${environment}`),
    }));
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          label={t("temperature.label")}
          buttonClassName="text-sm"
          shouldKeepOrder
          disabled={isSaving}
          value={today.temperature}
          options={TEMPERATURE_BANDS.map((band) => ({
            value: band,
            label: t(`temperature.options.${band}`),
          }))}
          onChange={(next) => {
            if (isTemperatureBand(next)) onSave({ temperature: next });
          }}
        />
        <Select
          label={t("environment.label")}
          buttonClassName="text-sm"
          disabled={isSaving}
          value={today.environment}
          groups={[
            {
              label: t("environment.common"),
              options: environmentOptions(COMMON_ENVIRONMENTS),
            },
            {
              label: t("environment.extreme"),
              options: environmentOptions(EXTREME_ENVIRONMENTS),
            },
          ]}
          onChange={(next) => {
            if (isWorldEnvironment(next)) onSave({ environment: next });
          }}
        />
        <p
          className="text-sm text-ink-muted sm:col-span-2"
          data-testid="today-temperature-effect"
        >
          {t(`temperature.effects.${today.temperature}`)}{" "}
          {t("temperature.humidityNote")}
        </p>
      </div>
      {today.currentDay !== null && (
        <WeatherSection
          campaignId={campaignId}
          today={today}
          currentDay={today.currentDay}
          isSaving={isSaving}
          onSave={onSave}
        />
      )}
    </>
  );
}

function WeatherSection({
  campaignId,
  today,
  currentDay,
  isSaving,
  onSave,
}: {
  campaignId: number;
  today: CampaignToday;
  currentDay: number;
  isSaving: boolean;
  onSave: (patch: CampaignTodayPatch) => void;
}) {
  const t = useTranslations("calendar.today");
  const id = useId();
  return (
    <section
      className="rounded-md border border-rule bg-surface p-4"
      aria-labelledby={`${id}-weather`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 id={`${id}-weather`} className="font-display text-lg font-semibold">
          {t("weather.title")}
        </h3>
        <Button
          variant="secondary"
          onClick={() => onSave({ weatherSeed: today.weatherSeed + 1 })}
          disabled={isSaving}
        >
          {t("weather.reroll")}
        </Button>
      </div>
      <TodayWeather
        report={generateWeather({
          campaignId,
          universalDay: currentDay,
          hour: today.currentHour,
          environment: today.environment,
          temperature: today.temperature,
          reroll: today.weatherSeed,
        })}
      />
    </section>
  );
}
