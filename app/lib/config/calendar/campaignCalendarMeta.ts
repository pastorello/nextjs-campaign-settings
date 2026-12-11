import { z } from "zod";

import PageMeta from "@/app/lib/definitions/interfaces/meta/PageMeta";
import ControlType from "@/app/lib/definitions/types/ControlType";
import FieldType from "@/app/lib/definitions/types/FieldType";
import universalDayValidator from "@/app/lib/utils/validators/universalDayValidator";
import worldHourValidator from "@/app/lib/utils/validators/worldHourValidator";
import { TEMPERATURE_BANDS } from "@/app/lib/weather/TemperatureBand";
import { WORLD_ENVIRONMENTS } from "@/app/lib/weather/WorldEnvironment";

/**
 * A campaign's calendar field (SPEC-014 §5.5, T6): its current in-world
 * day, a universal day. `null` clears it — "no today" is a real state, in
 * which nothing reads as past. Not in `campaignMeta`: the campaign's form
 * does not edit it; the calendar page's `CurrentDayForm` does, through
 * `WorldDateInput`, and consumes this validator and label key (ADR-0011).
 *
 * The other four are SPEC-036's "now" — the hour, PF2's temperature and
 * environment, and the weather's re-roll count — edited by the campaign's
 * `TodayWidget` and saved by `updateCampaignToday`.
 */
const campaignCalendarMeta = {
  currentDay: {
    metaField: "currentDay",
    labelKey: "calendar.campaign.today.label",
    defaultValue: null,
    fieldType: FieldType.integer,
    controlType: ControlType.Text,
    validator: universalDayValidator.nullable(),
  },
  currentHour: {
    metaField: "currentHour",
    labelKey: "calendar.today.hour",
    defaultValue: null,
    fieldType: FieldType.integer,
    controlType: ControlType.Select,
    validator: worldHourValidator,
  },
  temperature: {
    metaField: "temperature",
    labelKey: "calendar.today.temperature.label",
    defaultValue: "normal",
    fieldType: FieldType.string,
    controlType: ControlType.Select,
    validator: z.enum(TEMPERATURE_BANDS),
  },
  environment: {
    metaField: "environment",
    labelKey: "calendar.today.environment.label",
    defaultValue: "plains",
    fieldType: FieldType.string,
    controlType: ControlType.Select,
    validator: z.enum(WORLD_ENVIRONMENTS),
  },
  weatherSeed: {
    metaField: "weatherSeed",
    labelKey: "calendar.today.weather.title",
    defaultValue: 0,
    fieldType: FieldType.integer,
    controlType: ControlType.Text,
    validator: z.number().int().min(0).max(2_147_483_647),
  },
} satisfies Record<string, PageMeta>;

export default campaignCalendarMeta;
