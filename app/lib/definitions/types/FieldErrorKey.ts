/**
 * Every message a mutation can refuse a field with, as a key under
 * `common.fieldErrors` in `messages/{it,en}.json` (TD-124). Server code
 * returns one of these, never prose; the render boundary translates it
 * (ADR-0007). A key missing from either catalogue fails
 * `FieldErrorKey.test.ts`.
 *
 * The first group is what `toFieldErrors` derives from Zod's own issue
 * codes, so Zod's English default messages never reach the UI. The second
 * is the keys a schema passes as a custom Zod `message` — `toFieldErrors`
 * recognises them by membership in this list. The rest are the data
 * layer's own refusals.
 */
export const FIELD_ERROR_KEYS = [
  // Derived from Zod issue codes
  "invalid",
  "invalidType",
  "invalidFormat",
  "invalidOption",
  "tooShort",
  "tooLong",
  "tooFewItems",
  "tooManyItems",
  "tooSmall",
  "tooSmallExclusive",
  "tooBig",
  "tooBigExclusive",
  "notMultipleOf",
  "unrecognizedKeys",
  // Custom schema messages
  "positiveAmount",
  "lootLinksBoth",
  "landmarkWithoutZone",
  "beforeDawnOfTime",
  "dayNotInMonth",
  "monthNamesCount",
  "weekdayNamesCount",
  "endBeforeStart",
  "repeatSpansOverAYear",
  "campaignEventNoLinks",
  "diceExpression",
  "searchAliasesCount",
  "searchAliasTooLong",
  // Data-layer refusals
  "areaCentreOutside",
  "areaSelfIntersects",
  "areaTooSmall",
  "areaOverlaps",
  "areaCoversPlaces",
  "pointInsideArea",
  "placeOnOwnMap",
  "placeInsideOwnSubtree",
  "placeNotFound",
  "placeNeedsParent",
  "placeAlreadyPositioned",
  "rootCannotBePlaced",
  "rootCannotBeUnplaced",
  "rootHasNoParent",
  "worldAlreadyExists",
  "landmarkNotFound",
  "landmarkAlreadyPositioned",
  "zoneNotFound",
  "zoneLandmarkMismatch",
  "factionNotFound",
  "npcNotFound",
  "alreadyAtLocation",
  "noZonesAvailable",
  "deityNotFound",
  "adventureOrderMismatch",
  "sceneOrderMismatch",
  "sceneCreatureOrderMismatch",
  "lootOrderMismatch",
  "dateSystemNotFound",
  "universalDateSystemFixed",
  "universalDateSystemUndeletable",
  "defaultDateSystemUndeletable",
  "adventureNotInCampaign",
  "sceneNotInAdventure",
  "sceneNotInCampaign",
  // Record image upload refusals (SPEC-020, ADR-0017)
  "imageRequired",
  "imageTooLarge",
  "imageUnsupportedType",
  "imageUndecodable",
  "imageStoreFailed",
  // Attaching an uploaded image to a record (SPEC-020 T3)
  "imageNotFound",
  "imageInUse",
  // Daggerheart catalogues (SPEC-021)
  "dhDomainNotFound",
  "dhDomainInUse",
  // Daggerheart classes and subclasses (SPEC-021 T4, T5)
  "domainsMustDiffer",
  "classNeedsFeature",
  "classHasSubclasses",
  "classFeatureOrderMismatch",
  "subclassFeatureOrderMismatch",
  // Daggerheart stat blocks (SPEC-028)
  "hordeNeedsDensity",
  "densityOnlyForHorde",
  "thresholdsRequired",
  "thresholdsPair",
  "majorBelowSevere",
  "adversaryNotFound",
  "adversaryInEnvironments",
  "adversaryExperienceOrderMismatch",
  "adversaryFeatureOrderMismatch",
  "environmentFeatureOrderMismatch",
  // Daggerheart equipment (SPEC-029)
  "featureNeedsBoth",
  // Daggerheart campaigns (SPEC-030)
  "notInThisSystem",
  // Accounts (SPEC-022 T2, T3)
  "accountNotFound",
  "emailTaken",
  "wrongPassword",
  "lastActiveDm",
  // Campaign membership (SPEC-022 T5)
  "campaignNotFound",
  "sessionNoteNotFound",
  "notAPlayer",
  // Reveals (SPEC-022 T6)
  "revealWrongSystem",
  // Copying an adventure (SPEC-032 T5)
  "adventureNotFound",
  "copyWrongSystem",
  // Quick-reference pins (SPEC-040)
  "pinWrongSystem",
  "pinRecordNotFound",
  "pinCapReached",
  "pinOrderMismatch",
] as const;

type FieldErrorKey = (typeof FIELD_ERROR_KEYS)[number];

export default FieldErrorKey;
