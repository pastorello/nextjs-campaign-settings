import type { ZodType } from "zod";
import { describe, expect, it } from "vitest";

import { MAX_INT4 } from "./constants";
import pageMetaFields from "./pageMetaFields";
import adventureMeta from "./campaigns/adventureMeta";
import campaignMeta from "./campaigns/campaignMeta";
import lootMeta from "./campaigns/lootMeta";
import sceneCreatureMeta from "./campaigns/sceneCreatureMeta";
import sceneMeta from "./campaigns/sceneMeta";
import sessionNoteMeta from "./campaigns/sessionNoteMeta";
import dhClassFeatureMeta from "./daggerheart/dhClassFeatureMeta";
import {
  dhAdversaryExperienceMeta,
  dhAdversaryFeatureMeta,
  dhEnvironmentFeatureMeta,
} from "./daggerheart/dhStatBlockRowMetas";
import zoneGridMeta from "./geography/zoneGridMeta";

const registries: Record<string, Record<string, { validator: ZodType }>> = {
  pageMetaFields,
  adventureMeta,
  campaignMeta,
  lootMeta,
  sceneCreatureMeta,
  sceneMeta,
  sessionNoteMeta,
  dhClassFeatureMeta,
  dhAdversaryExperienceMeta,
  dhAdversaryFeatureMeta,
  dhEnvironmentFeatureMeta,
  zoneGridMeta,
};

/** The fields a text control's digits reach as a number. */
const typedIntegers = Object.entries(registries).flatMap(([name, fields]) =>
  Object.entries(fields)
    .filter(([, { validator }]) => validator.safeParse("1").data === 1)
    .map(([field, { validator }]) => ({ field: `${name}.${field}`, validator }))
);

// TD-179: a number that passes the form but not the column is an error page,
// not a message beside the field.
describe("typed integers fit their int4 column", () => {
  it("finds the fields to check", () => {
    expect(typedIntegers.length).toBeGreaterThan(20);
  });

  it.each(typedIntegers)("$field", ({ validator }) => {
    expect(validator.safeParse(String(MAX_INT4 + 1)).success).toBe(false);
    expect(validator.safeParse(String(-MAX_INT4 - 2)).success).toBe(false);
  });
});
