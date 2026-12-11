import type TemperatureBand from "@/app/lib/weather/TemperatureBand";
import type WorldEnvironment from "@/app/lib/weather/WorldEnvironment";

/**
 * The parts of a campaign's "now" one save may change (SPEC-036); any key
 * left out keeps its stored value.
 */
interface CampaignTodayPatch {
  currentDay?: number | null;
  currentHour?: number | null;
  temperature?: TemperatureBand;
  environment?: WorldEnvironment;
  weatherSeed?: number;
}

export default CampaignTodayPatch;
