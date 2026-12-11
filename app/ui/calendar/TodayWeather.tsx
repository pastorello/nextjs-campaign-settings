import { useTranslations } from "next-intl";

import type WeatherReport from "@/app/lib/weather/WeatherReport";

/**
 * A generated weather report (SPEC-036 §5.4) read as a few short sentences:
 * the sky (by day or by night), what falls, the wind, then anything
 * notable. Each piece is catalogue copy keyed by the generator's
 * identifiers, so the same report reads in either language.
 */
export default function TodayWeather({ report }: { report: WeatherReport }) {
  const t = useTranslations("calendar.today.weather");
  const sentences = [
    report.sky && t(`sky.${report.sky}.${report.isNight ? "night" : "day"}`),
    report.precipitation && t(`precipitation.${report.precipitation}`),
    report.wind && t(`wind.${report.wind}`),
    ...report.phenomena.map((phenomenon) => t(`phenomena.${phenomenon}`)),
  ].filter((sentence): sentence is string => Boolean(sentence));

  return (
    <p
      className="text-base leading-relaxed text-ink"
      data-testid="today-weather"
    >
      {sentences.join(" ")}
    </p>
  );
}
