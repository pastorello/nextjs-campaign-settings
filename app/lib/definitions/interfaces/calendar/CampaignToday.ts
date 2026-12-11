import type TemperatureBand from "@/app/lib/weather/TemperatureBand";
import type WorldEnvironment from "@/app/lib/weather/WorldEnvironment";

/** A campaign's "now" as stored (SPEC-036): day, hour, climate, re-roll. */
interface CampaignToday {
  /** A universal day; `null` = no current day set. */
  currentDay: number | null;
  /** 0–23; `null` = no hour set. */
  currentHour: number | null;
  temperature: TemperatureBand;
  environment: WorldEnvironment;
  weatherSeed: number;
}

export default CampaignToday;
