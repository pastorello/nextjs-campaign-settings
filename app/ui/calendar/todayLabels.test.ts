import { describe, expect, it } from "vitest";

import { DAYLIGHT_PERIODS } from "@/app/lib/calendar/DaylightPeriod";
import { SEASONS } from "@/app/lib/calendar/Season";
import { TEMPERATURE_BANDS } from "@/app/lib/weather/TemperatureBand";
import { WORLD_ENVIRONMENTS } from "@/app/lib/weather/WorldEnvironment";
import en from "@/messages/en.json";
import it_ from "@/messages/it.json";

/*
 * The current day's panel builds its keys at runtime from closed
 * vocabularies (SPEC-036), so no compiler catches a missing word: this does.
 * The weather's own pieces are checked in `generateWeather.test.ts`.
 */
describe("the current day's labels (SPEC-036)", () => {
  for (const [locale, messages] of [
    ["it", it_],
    ["en", en],
  ] as const) {
    it(`names every light, season, temperature and environment in ${locale}`, () => {
      const today = messages.calendar.today;
      const light: Record<string, string> = today.light;
      const season: Record<string, string> = today.season;
      const bands: Record<string, string> = today.temperature.options;
      const effects: Record<string, string> = today.temperature.effects;
      const environments: Record<string, string> = today.environment.options;

      for (const period of DAYLIGHT_PERIODS) expect(light[period]).toBeTruthy();
      for (const name of SEASONS) expect(season[name]).toBeTruthy();
      for (const band of TEMPERATURE_BANDS) {
        expect(bands[band]).toBeTruthy();
        expect(effects[band]).toBeTruthy();
      }
      for (const environment of WORLD_ENVIRONMENTS) {
        expect(environments[environment]).toBeTruthy();
      }
    });
  }
});
