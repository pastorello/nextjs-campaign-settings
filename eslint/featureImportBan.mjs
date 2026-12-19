// ADR-0030: one feature may not import another. Domain features never import
// each other; shared features (record machinery, the app shell and what every
// domain page composes) never import a domain. The two registries that must
// name every domain, and tests, are the exception.
/** ADR-0030: features that hold one domain's UI. */
const DOMAIN_FEATURES = [
  "accounts",
  "auth",
  "campaigns",
  "daggerheart",
  "dashboard",
  "deities",
  "factions",
  "import",
  "magic-items",
  "npc",
  "spells",
  "treasures",
];

/** Features every domain composes: record machinery, shell, world, links. */
const SHARED_FEATURES = [
  "app-shell",
  "calendar",
  "geography",
  "pins",
  "records",
  "richText",
  "search",
  "sessionMentions",
];

/** The registries that map each domain to its component. */
const FEATURE_REGISTRIES = [
  "app/features/pins/PinnedRow.tsx",
  "app/features/records/list/libraries/**",
];

/** A test may cover several domains at once (`records/cardImages.test`). */
const FEATURE_TESTS = ["app/features/**/*.test.{ts,tsx}"];

function banOf(features) {
  return {
    patterns: [
      {
        group: features.map((feature) => `@/app/features/${feature}/**`),
        message:
          "A feature may not import another domain's feature (ADR-0030); move the shared piece to app/components, a shared feature or app/lib.",
      },
    ],
  };
}

/** @type {import("eslint").Linter.Config[]} */
export const featureImportBan = [
  ...DOMAIN_FEATURES.map((feature) => ({
    files: [`app/features/${feature}/**/*.{ts,tsx}`],
    ignores: FEATURE_TESTS,
    rules: {
      "no-restricted-imports": [
        "error",
        banOf(DOMAIN_FEATURES.filter((other) => other !== feature)),
      ],
    },
  })),
  {
    files: SHARED_FEATURES.map(
      (feature) => `app/features/${feature}/**/*.{ts,tsx}`
    ),
    ignores: [...FEATURE_REGISTRIES, ...FEATURE_TESTS],
    rules: {
      "no-restricted-imports": ["error", banOf(DOMAIN_FEATURES)],
    },
  },
];
