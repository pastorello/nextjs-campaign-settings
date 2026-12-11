import { daylightPeriodOf } from "@/app/lib/calendar/daylightPeriodOf";
import { seasonOf } from "@/app/lib/calendar/seasonOf";
import type Season from "@/app/lib/calendar/Season";
import { seededRandom } from "./seededRandom";
import { temperatureStep } from "./TemperatureBand";
import type TemperatureBand from "./TemperatureBand";
import type WeatherReport from "./WeatherReport";
import type { Phenomenon, Precipitation, Sky, Wind } from "./WeatherReport";
import type WorldEnvironment from "./WorldEnvironment";

export interface WeatherInput {
  campaignId: number;
  universalDay: number;
  /** 0–23, or `null` when the campaign has no hour set (read as morning). */
  hour: number | null;
  environment: WorldEnvironment;
  temperature: TemperatureBand;
  /** The DM's re-roll count: each value gives a different, stable sky. */
  reroll: number;
}

/** How likely a day is to bring rain or snow, before season and heat. */
const WETNESS: Record<WorldEnvironment, number> = {
  aquatic: 0.35,
  arctic: 0.3,
  desert: 0.05,
  forest: 0.35,
  mountain: 0.4,
  plains: 0.25,
  swamp: 0.45,
  urban: 0.25,
  aerial: 0.35,
  glacier: 0.3,
  volcanic: 0.25,
  undersea: 0,
  underground: 0,
};

/** How windy a place tends to be: added to the day's wind roll. */
const EXPOSURE: Record<WorldEnvironment, number> = {
  aquatic: 0.25,
  arctic: 0.25,
  desert: 0.15,
  forest: -0.25,
  mountain: 0.3,
  plains: 0.15,
  swamp: -0.15,
  urban: -0.2,
  aerial: 0.4,
  glacier: 0.3,
  volcanic: 0.1,
  undersea: 0,
  underground: 0,
};

const SEASON_WETNESS: Record<Season, number> = {
  winter: 1,
  spring: 1.2,
  summer: 0.75,
  autumn: 1.3,
};

const SKY_STEPS: readonly Sky[] = ["clear", "fewClouds", "cloudy", "overcast"];
const WIND_STEPS: readonly Wind[] = ["calm", "breeze", "strong", "gale"];

/**
 * A random but stable description of the weather (SPEC-036 §5.4) for one
 * campaign at one hour, from the environment, the temperature, the season
 * (the day of the year) and the part of the day. The day's broad pattern —
 * whether it is a wet day, how cloudy, how windy — is drawn once per day;
 * each six-hour part of the day then varies it, so the sky does not jump
 * at every hour but does change between morning and evening. The same
 * inputs always give the same report; `reroll` gives the DM another one.
 *
 * It is a table aid, not a climate model: the weights are tuned for
 * plausibility, recorded in `docs/domain/calendar.md`, "Weather".
 */
export function generateWeather(input: WeatherInput): WeatherReport {
  const { campaignId, universalDay, hour, environment, temperature, reroll } =
    input;
  const part = hour === null ? 1 : Math.floor(hour / 6);
  const period =
    hour === null ? "morning" : daylightPeriodOf(universalDay, hour);
  const isNight =
    period === "evening" || period === "midnight" || period === "deepNight";
  const daily = seededRandom(campaignId, universalDay, reroll);
  const local = seededRandom(campaignId, universalDay, reroll, part + 1);

  if (environment === "underground") {
    return {
      sky: null,
      precipitation: null,
      wind: null,
      phenomena: [pick(daily(), ["stillAir", "draught", "dripping"])],
      isNight,
    };
  }
  if (environment === "undersea") {
    return {
      sky: null,
      precipitation: null,
      wind: null,
      phenomena: [
        pick(daily(), ["calmCurrents", "strongCurrents"]),
        pick(local(), ["clearWater", "murkyWater"]),
      ],
      isNight,
    };
  }

  const season = seasonOf(universalDay);
  const heat = temperatureStep(temperature);
  // Heat dries the air; the hottest bands hardly ever see rain.
  const heatDryness = heat >= 3 ? 0.2 : heat >= 1 ? 0.5 : 1;
  const wetness = WETNESS[environment] * SEASON_WETNESS[season] * heatDryness;
  const isWetDay = daily() < wetness;

  // Cloud cover: a wet day is at least cloudy; then each part of the day
  // drifts one step either way.
  let cloud = isWetDay ? 2 + Math.round(daily()) : Math.floor(daily() * 3);
  if (local() < 0.4) cloud = clamp(cloud + (local() < 0.5 ? -1 : 1), 0, 3);
  if (heat >= 3 && !isWetDay) cloud = Math.min(cloud, 1);

  const windRoll = clamp(
    daily() + EXPOSURE[environment] + (local() - 0.5) * 0.3,
    0,
    0.999
  );
  let wind = WIND_STEPS[Math.floor(windRoll * 4)] ?? "calm";

  // Rain does not fall all day: two parts in three of a wet day.
  let precipitation: Precipitation | null = null;
  if (isWetDay && local() < 0.65 && cloud >= 2) {
    precipitation = precipitationFor(local(), heat, season, part, environment);
    if (precipitation === "thunderstorm" && wind === "calm") wind = "strong";
    if (precipitation === "heavyRain" || precipitation === "thunderstorm")
      cloud = 3;
  }

  const phenomena: Phenomenon[] = [];
  const quiet = wind === "calm" || wind === "breeze";
  if (environment === "volcanic" && daily() < 0.5) phenomena.push("ashCloud");
  if (
    precipitation === null &&
    quiet &&
    heat <= 0 &&
    (part === 0 || part === 1)
  ) {
    const foggy =
      environment === "swamp" || environment === "aquatic" ? 0.5 : 0.25;
    const seasonal = season === "autumn" || season === "winter" ? 1.4 : 0.8;
    const roll = local();
    if (roll < foggy * seasonal * 0.6) phenomena.push("fog");
    else if (roll < foggy * seasonal) phenomena.push("mist");
  }
  if (heat >= 1 && !isNight && cloud <= 1) phenomena.push("heatHaze");
  if (environment === "desert" && (wind === "strong" || wind === "gale")) {
    phenomena.push("sandstorm");
  }
  if (
    (precipitation === "snow" || precipitation === "heavySnow") &&
    (wind === "strong" || wind === "gale")
  ) {
    phenomena.push("blizzard");
  }
  if (
    (environment === "arctic" || environment === "glacier") &&
    isNight &&
    cloud <= 1 &&
    local() < 0.3
  ) {
    phenomena.push("aurora");
  }
  if (environment === "aerial" && cloud <= 2 && local() < 0.5) {
    phenomena.push("seaOfClouds");
  }
  if (environment === "aquatic" && (wind === "strong" || wind === "gale")) {
    phenomena.push("roughSea");
  }

  return {
    sky: SKY_STEPS[cloud] ?? "clear",
    precipitation,
    wind,
    phenomena,
    isNight,
  };
}

function precipitationFor(
  roll: number,
  heat: number,
  season: Season,
  part: number,
  environment: WorldEnvironment
): Precipitation {
  if (environment === "volcanic" && roll < 0.4) return "ashfall";
  if (heat <= -2) return roll < 0.6 ? "snow" : "heavySnow";
  if (heat === -1)
    return roll < 0.45 ? "snow" : roll < 0.8 ? "sleet" : "heavySnow";
  // Storms build in the warm afternoons and evenings.
  const stormy =
    (season === "summer" || heat >= 1) && (part === 2 || part === 3);
  if (stormy && roll < 0.45) return "thunderstorm";
  if (season === "spring" && roll > 0.95) return "hail";
  if (roll < 0.35) return "drizzle";
  if (roll < 0.8) return "rain";
  return "heavyRain";
}

function pick<T>(roll: number, options: readonly [T, ...T[]]): T {
  return options[Math.floor(roll * options.length)] ?? options[0];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
