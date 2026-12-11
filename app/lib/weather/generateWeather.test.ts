import { describe, expect, it } from "vitest";

import { dateToUniversalDay } from "@/app/lib/calendar/dateToUniversalDay";
import { generateWeather, WeatherInput } from "./generateWeather";
import { TEMPERATURE_BANDS } from "./TemperatureBand";
import { WORLD_ENVIRONMENTS } from "./WorldEnvironment";
import en from "@/messages/en.json";
import it_ from "@/messages/it.json";

const SUMMER_DAY = dateToUniversalDay({
  universalYear: 5,
  monthIndex: 6,
  day: 10,
});

const base: WeatherInput = {
  campaignId: 1,
  universalDay: SUMMER_DAY,
  hour: 14,
  environment: "plains",
  temperature: "normal",
  reroll: 0,
};

/** Every report over a run of days, for statistical checks. */
function reports(overrides: Partial<WeatherInput>, days = 365) {
  return Array.from({ length: days }, (_, offset) =>
    generateWeather({
      ...base,
      ...overrides,
      universalDay: (overrides.universalDay ?? base.universalDay) + offset,
    })
  );
}

describe("generateWeather (SPEC-036 §5.4)", () => {
  it("gives the same report for the same inputs", () => {
    expect(generateWeather(base)).toEqual(generateWeather({ ...base }));
  });

  it("gives another report on a re-roll, for at least some days", () => {
    const first = reports({ reroll: 0 }, 30);
    const second = reports({ reroll: 1 }, 30);
    expect(first).not.toEqual(second);
  });

  it("keeps the sky stable within one six-hour part of the day", () => {
    expect(generateWeather({ ...base, hour: 12 })).toEqual(
      generateWeather({ ...base, hour: 13 })
    );
  });

  it("reads the sky by night after sunset and by day at noon", () => {
    expect(generateWeather({ ...base, hour: 23 }).isNight).toBe(true);
    expect(generateWeather({ ...base, hour: 12 }).isNight).toBe(false);
  });

  it("never rains below freezing: cold bands only snow or sleet", () => {
    const falls = reports({
      temperature: "severeCold",
      environment: "mountain",
    })
      .map(({ precipitation }) => precipitation)
      .filter((value) => value !== null);
    expect(falls.length).toBeGreaterThan(0);
    for (const value of falls) expect(["snow", "heavySnow"]).toContain(value);
  });

  it("makes a desert far drier than a swamp", () => {
    const wetDays = (environment: WeatherInput["environment"]) =>
      reports({ environment }).filter(({ precipitation }) => precipitation)
        .length;
    expect(wetDays("desert")).toBeLessThan(wetDays("swamp") / 3);
  });

  it("has no sky or wind underground or undersea, only conditions", () => {
    for (const environment of ["underground", "undersea"] as const) {
      const report = generateWeather({ ...base, environment });
      expect(report.sky).toBeNull();
      expect(report.wind).toBeNull();
      expect(report.precipitation).toBeNull();
      expect(report.phenomena.length).toBeGreaterThan(0);
    }
  });

  it("only produces pieces the catalogues have words for, in every environment and temperature", () => {
    for (const messages of [en, it_]) {
      const words = messages.calendar.today.weather;
      const sky: Record<string, unknown> = words.sky;
      const precipitation: Record<string, unknown> = words.precipitation;
      const wind: Record<string, unknown> = words.wind;
      const phenomena: Record<string, unknown> = words.phenomena;
      for (const environment of WORLD_ENVIRONMENTS) {
        for (const temperature of TEMPERATURE_BANDS) {
          for (const hour of [3, 9, 15, 21]) {
            for (const report of reports(
              { environment, temperature, hour },
              40
            )) {
              if (report.sky) expect(sky[report.sky]).toBeTruthy();
              if (report.precipitation) {
                expect(precipitation[report.precipitation]).toBeTruthy();
              }
              if (report.wind) expect(wind[report.wind]).toBeTruthy();
              for (const p of report.phenomena)
                expect(phenomena[p]).toBeTruthy();
            }
          }
        }
      }
    }
  });
});
