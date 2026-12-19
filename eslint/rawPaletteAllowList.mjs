// SPEC-035 §5.5: the files exempt from the raw-palette lint rule. Generated
// 2026-12-08 from the rule's offenders; every rollout PR (SPEC-035 §9)
// deleted the files it migrated, and T8 (2026-12-09) removed the last of the
// UI. What remains is campaign content, not chrome: a deity's magic colour and
// a Daggerheart domain's colour are data the DM chose, mapped to palette
// classes, plus the two tests that assert those classes. A new file is never
// added here. Brackets in a path must be escaped, since these are globs.
export const RAW_PALETTE_ALLOW_LIST = [
  "app/lib/config/daggerheart/dhDomainColours.ts",
  "app/lib/config/deity/magicColors.ts",
  "app/lib/utils/data/getOptionColorClass.test.ts",
  "app/features/daggerheart/domain-cards/DhDomainCardView.test.tsx",
];
