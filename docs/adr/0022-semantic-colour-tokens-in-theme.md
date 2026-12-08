# ADR-0022: Semantic colour tokens in Tailwind's `@theme`, enforced by a ratcheting lint rule

- **Status:** Accepted
- **Date:** 2026-12-08
- **Deciders:** Maintainer (DM)
- **Related:** [SPEC-035](../specs/035-design-system.md), [ADR-0021](./0021-storybook-for-ui-components.md), TD-112, TD-115, CLAUDE.md rule 8

## Context

SPEC-035 gives the app one visual direction (parchment, ink, rubric red). The code has no place to say that once. Checked 2026-12-08: 868 raw Tailwind palette classes, 154 distinct, across six greys and a dozen accent families. CLAUDE.md rule 8 requires Tailwind utilities and forbids inline `style`, including in the Leaflet HTML strings in `app/modules/maps/**`. Tailwind v4 is CSS-first: since TD-112 there is no `tailwind.config.ts`, and `app/ui/global.css`'s `@theme` is where tokens live. The project ratchets new checks rather than flipping them (AGENT_WORKFLOW).

## Decision

We will declare the palette as **semantic** colour variables in `@theme` (`--color-surface`, `--color-ink`, `--color-accent`, `--color-rule-strong`, …, per SPEC-035 §5.1). Components will use only the utilities those generate. An **ESLint rule will reject raw palette classes**, with an allow-list of not-yet-migrated files that each rollout PR shrinks until it is deleted.

## Alternatives considered

### Override Tailwind's own palette (`--color-gray-*`, `--color-blue-*`)

This repoints every existing class at parchment shades in one commit, with no markup changes. We rejected it because the names would lie: `bg-blue-600` would render red. Six grey families would still mean six arbitrary choices, and nothing would stop the next one. TD-112's reverted blue override also showed that a silent palette change shifts contrast at a dozen call sites nobody re-checks.

### Thematic token names (`parchment`, `rubric`, `gilt`)

These evoke the theme and are pleasant to read. We rejected them because the names would be wrong the day a second theme exists (SPEC-035 open question 1), and because `accent`, `danger` and `surface` tell a new contributor what a token is for. The thematic names survive as the spec's descriptions.

### CSS custom properties without `@theme`, used through arbitrary values (`bg-[var(--surface)]`)

This keeps the tokens out of Tailwind's namespace. We rejected it because it is noisier at every call site, and editor autocompletion and Tailwind's class sorting lose sight of it.

### A lint rule switched on for every file at once

The rule would be honest, but it would fail on 868 classes on day one. That breaks the ratchet principle and forces either one huge PR or an `eslint-disable` in every file.

## Consequences

**Positive**

- One file changes the look. A second theme becomes a second set of values for the same names.
- Drift is caught by `pnpm lint`, not by review.
- Storybook's Foundations page can render the tokens straight from the CSS.

**Negative**

- Tailwind's default palette stays available underneath, so the lint rule is the only thing keeping it unused.
- The allow-list is a temporary second source of truth about migration state.

**Neutral / follow-up work**

- SPEC-035 §9 slices the migration into seven PRs.
- Leaflet's own control CSS is restyled in `global.css` under `@layer components`. It is the one non-utility styling, because Leaflet renders that markup itself.

## Revisit when

The DM asks for a second theme (dark mode, or a per-system accent). The decision should hold, and only the values multiply. If the token names stop fitting, rename them here first.
