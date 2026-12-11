/**
 * The pieces of a generated weather description (SPEC-036 §5.4). Every
 * field is an identifier; `TodayWeather` turns each into a sentence from
 * the message catalogues, so the generator stays testable and bilingual.
 */
export const SKIES = ["clear", "fewClouds", "cloudy", "overcast"] as const;
export type Sky = (typeof SKIES)[number];

export const PRECIPITATIONS = [
  "drizzle",
  "rain",
  "heavyRain",
  "thunderstorm",
  "sleet",
  "snow",
  "heavySnow",
  "hail",
  "ashfall",
] as const;
export type Precipitation = (typeof PRECIPITATIONS)[number];

export const WINDS = ["calm", "breeze", "strong", "gale"] as const;
export type Wind = (typeof WINDS)[number];

export const PHENOMENA = [
  "fog",
  "mist",
  "heatHaze",
  "sandstorm",
  "blizzard",
  "aurora",
  "ashCloud",
  "seaOfClouds",
  "roughSea",
  "stillAir",
  "draught",
  "dripping",
  "calmCurrents",
  "strongCurrents",
  "murkyWater",
  "clearWater",
] as const;
export type Phenomenon = (typeof PHENOMENA)[number];

interface WeatherReport {
  /** `null` under the waves or underground, where there is no sky. */
  sky: Sky | null;
  /** `null` when nothing falls. */
  precipitation: Precipitation | null;
  /** `null` where wind means nothing (undersea, underground). */
  wind: Wind | null;
  /** Zero or more notable conditions, in display order. */
  phenomena: Phenomenon[];
  /** Whether the sky is read by night (stars) or by day (sun). */
  isNight: boolean;
}

export default WeatherReport;
