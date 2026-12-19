import next from "eslint-config-next/core-web-vitals";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";
import { rawPaletteRule } from "./eslint/rawPaletteClasses.mjs";
import { RAW_PALETTE_ALLOW_LIST } from "./eslint/rawPaletteAllowList.mjs";
import { textSizeRule } from "./eslint/textSizeFloor.mjs";
import { TEXT_SIZE_ALLOW_LIST } from "./eslint/textSizeAllowList.mjs";
import storybook from "eslint-plugin-storybook";
import betterTailwind from "eslint-plugin-better-tailwindcss";
import { featureImportBan } from "./eslint/featureImportBan.mjs";
import { summaryPopupRule } from "./eslint/summaryPopupRule.mjs";

const CLASS_RULE_FILES = ["app/**/*.{ts,tsx}", ".storybook/**/*.{ts,tsx}"];
const VENDORED_MAP_PRIMITIVES = "app/modules/maps/components/ui/**";

export default tseslint.config(
  {
    ignores: [
      ".next/**",
      "generated/**",
      "node_modules/**",
      "coverage/**",
      "public/**",
      // Agent worktrees are whole checkouts of this repo living under
      // .claude/worktrees/. Without this, `pnpm lint` reports every finding
      // twice over and exits non-zero on a copy nobody is editing.
      ".claude/**",
      "next-env.d.ts",
      "*.tsbuildinfo",
      // `pnpm storybook:build`'s output (ADR-0021).
      "storybook-static/**",
    ],
  },

  // React, hooks, imports, jsx-a11y and the Next-specific rules. jsx-a11y ships
  // inside this config, so TD-05's "add eslint-plugin-jsx-a11y" is already met.
  ...next,

  // Type-aware linting. `projectService` lets typescript-eslint resolve the
  // right tsconfig per file without listing them here.
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  {
    rules: {
      // Unused locals, params and imports are an error — the codebase passes
      // this today. A leading `_` exempts a parameter that a signature forces
      // (Next route handlers are `(request, context)` even when only one is
      // read). WorldMap.tsx and the vendored maps module keep unwired
      // scaffolding on purpose and opt out with a file-level disable comment
      // (see CLAUDE.md, "unused is not dead").
      "@typescript-eslint/no-unused-vars": [
        "error",
        { args: "after-used", argsIgnorePattern: "^_" },
      ],

      // ---------------------------------------------------------------------
      // Former severity-policy block (TD-22, closed 2026-07-29).
      //
      // Every rule below was a warning rather than an error for one reason:
      // `pnpm lint` had to be able to pass while the codebase still violated
      // it, or the CI gate would be red from birth. TD-22 tracked each one to
      // zero (see docs/TECH_DEBT.md) and they are back to "error" now, so a
      // regression here is a compile-time failure rather than a silent
      // re-accumulation. Left listed explicitly, rather than relying on
      // `recommendedTypeChecked`'s defaults, so the next person doesn't have
      // to guess which rules this project cares about enforcing.
      // ---------------------------------------------------------------------
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unsafe-assignment": "error",
      "@typescript-eslint/no-unsafe-call": "error",
      "@typescript-eslint/no-unsafe-member-access": "error",
      "@typescript-eslint/no-unsafe-argument": "error",
      "@typescript-eslint/no-unsafe-return": "error",
      "@typescript-eslint/no-unsafe-function-type": "error",
      "@typescript-eslint/no-unsafe-enum-comparison": "error",
      "@typescript-eslint/no-base-to-string": "error",
      "@typescript-eslint/restrict-template-expressions": "error",
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
      "@typescript-eslint/await-thenable": "error",
      "@typescript-eslint/require-await": "error",
      "react-hooks/immutability": "error",
      "@typescript-eslint/no-require-imports": "error",
      "@typescript-eslint/unbound-method": "error",
      "@typescript-eslint/no-unused-expressions": "error",
      "@typescript-eslint/no-unnecessary-type-assertion": "error",
    },
  },

  // Plain JS files are not in the TS program, so type-aware rules cannot run on
  // them — they crash rather than report. This must come *after* the rules
  // block above, which would otherwise switch them back on for .js as well.
  {
    files: ["**/*.js", "**/*.mjs", "**/*.cjs"],
    extends: [tseslint.configs.disableTypeChecked],
  },

  // `lhci` loads its config with `require()`, so lighthouserc.js is CommonJS
  // and reads Node built-ins and Playwright's Chromium path the same way
  // (SPEC-034). It is `.js`, not `.cjs`, because eslint-config-next's file
  // glob leaves `.cjs` out and its rules then crash on a missing plugin.
  {
    files: ["lighthouserc.js"],
    rules: {
      "@typescript-eslint/no-require-imports": "off",
    },
  },

  // `vi.mocked(prisma.spells.findUnique)` and `expect(prisma.spells.delete)`
  // tear a method off its object, which is exactly what `unbound-method`
  // exists to catch — for a *real* class instance, losing that receiver loses
  // `this`. Here the receiver is a `vi.mock()` stub: at runtime it is a plain
  // `vi.fn()` with no `this`-dependency, but its type still comes from the
  // real Prisma/NextAuth client, so the checker can't tell the difference.
  // Scoped to __test__/ rather than fixed case by case, because every new
  // mocked-delegate assertion hits the same false positive. TD-22.
  {
    files: ["__test__/**"],
    rules: {
      "@typescript-eslint/unbound-method": "off",
    },
  },

  // Two class-name rules, both `no-restricted-syntax` selectors:
  // - SPEC-035 §5.5 / ADR-0022: no raw Tailwind palette classes. A ratchet:
  //   files not yet moved onto the semantic tokens are listed in
  //   `eslint/rawPaletteAllowList.mjs`, each rollout PR removed its own, and
  //   the list only shrinks. Vendored map primitives are out of scope
  //   (CLAUDE.md, "unused is not dead").
  // - SPEC-038 §5.1: no text below 14px, except the vendored map files the
  //   app never renders (`eslint/textSizeAllowList.mjs`).
  // A file keeps one `no-restricted-syntax`: a later block replaces an
  // earlier one's, it does not add to it. So the rules are applied by three
  // blocks whose files do not overlap — both, palette only, floor only — and
  // `eslint/textSizeFloor.test.ts` resolves the config to prove it.
  {
    files: CLASS_RULE_FILES,
    ignores: [
      ...RAW_PALETTE_ALLOW_LIST,
      ...TEXT_SIZE_ALLOW_LIST,
      VENDORED_MAP_PRIMITIVES,
    ],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...rawPaletteRule.slice(1),
        ...textSizeRule.slice(1),
        ...summaryPopupRule.slice(1),
      ],
    },
  },
  {
    files: TEXT_SIZE_ALLOW_LIST,
    ignores: [VENDORED_MAP_PRIMITIVES],
    rules: {
      "no-restricted-syntax": [...rawPaletteRule, ...summaryPopupRule.slice(1)],
    },
  },
  {
    files: RAW_PALETTE_ALLOW_LIST,
    rules: {
      "no-restricted-syntax": [...textSizeRule, ...summaryPopupRule.slice(1)],
    },
  },

  // SPEC-044 T1: the UI rules (R2–R7, layer boundaries, size). Every rule here
  // is an error, and today's violations are listed in
  // `eslint-suppressions.json` (ESLint's bulk suppressions). That file is the
  // ratchet: a new violation fails, and so does a suppression that no longer
  // matches anything, so each fix must prune it
  // (`pnpm lint:prune`) and the count only goes down. SPEC-044 T23 deletes it.
  {
    files: ["app/**/*.{ts,tsx}"],
    ignores: [VENDORED_MAP_PRIMITIVES, "app/modules/maps/components/map/**"],
    plugins: { "better-tailwindcss": betterTailwind },
    settings: {
      "better-tailwindcss": { entryPoint: "app/styles/global.css" },
    },
    rules: {
      "better-tailwindcss/enforce-canonical-classes": "error",
      "better-tailwindcss/no-unknown-classes": "error",
      "react/button-has-type": "error",
      "jsx-a11y/no-static-element-interactions": "error",
      "jsx-a11y/no-noninteractive-element-interactions": "error",
      "jsx-a11y/no-noninteractive-tabindex": "error",
      "jsx-a11y/interactive-supports-focus": "error",
      "jsx-a11y/click-events-have-key-events": "error",
      "jsx-a11y/role-has-required-aria-props": "error",
    },
  },
  {
    files: ["app/**/*.tsx"],
    ignores: [
      "**/*.stories.tsx",
      "**/*.test.tsx",
      VENDORED_MAP_PRIMITIVES,
      "app/modules/maps/components/map/**",
    ],
    rules: {
      "max-lines": [
        "error",
        { max: 150, skipBlankLines: true, skipComments: true },
      ],
      "max-lines-per-function": [
        "error",
        { max: 80, skipBlankLines: true, skipComments: true },
      ],
      "@typescript-eslint/naming-convention": [
        "error",
        {
          selector: "typeProperty",
          types: ["boolean"],
          format: null,
          prefix: ["is", "has", "can", "should"],
          // Native attribute names, plus two names the UI does not choose:
          // `fear` is a Prisma column the Daggerheart feature forms mirror, and
          // `success` is the key the DELETE route handlers answer with.
          filter: {
            regex:
              "^(disabled|checked|required|open|multiple|readOnly|hidden|autoFocus|defaultChecked|defaultOpen|inert|draggable|ok|fear|success)$",
            match: false,
          },
        },
      ],
    },
  },
  // ADR-0030: the kit knows no domain and no server.
  {
    files: ["app/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/app/features/*", "@/app/features/**"],
              message: "app/components may not import app/features (ADR-0030).",
            },
            {
              group: [
                "@/app/lib/data/**",
                "@/app/lib/actions/**",
                "@/app/lib/connections/**",
                "@/auth",
              ],
              message:
                "app/components may not import server modules or Server Actions (ADR-0030).",
            },
          ],
        },
      ],
    },
  },

  ...featureImportBan,

  // CSF rules for `*.stories.tsx` and `.storybook/main.ts` (ADR-0021): a story
  // file must default-export its meta, export only stories, and use only
  // installed addons.
  ...storybook.configs["flat/recommended"],

  // Must stay last: turns off every stylistic rule Prettier owns.
  prettier
);
