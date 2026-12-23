# Feature Specs

One spec per feature, written **before** implementation. The spec is the artefact you and the AI agent agree on; the code is what follows from it.

## Why bother, on a solo project

Because the failure mode of AI-assisted development is not bad code — it is confidently-built _wrong_ code. An agent given "add tagging to spells" will produce something plausible and complete in twenty minutes, and you will discover it modelled tags as a comma-separated string in an existing column only once you try to filter by them. A spec forces the twenty seconds of thought that prevents that, and it moves the expensive conversation from code review to before any code exists.

It also produces, as a by-product, a written record of product reasoning — the reasoning that is otherwise lost the moment the session ends, and that the next session (yours or an agent's) would have to reconstruct from the code.

> _This line used to end "…which is exactly what a portfolio reviewer cannot otherwise see." `CLAUDE.md`'s 2026-08-01 decision retired the portfolio framing project-wide and asks explicitly that it not be reintroduced; this was a surviving instance, corrected 2026-08-13._

## Workflow

```
1. SPEC   docs/specs/NNN-feature-name.md      what & why. No implementation detail.
              ↓  agree before proceeding
2. PLAN   the "Implementation plan" section    how. Files, order, risks.
              ↓  agree before proceeding
3. TASKS  the "Task breakdown" section         one commit each, independently verifiable.
              ↓
4. BUILD  one task at a time, tests included
              ↓
5. CLOSE  tick acceptance criteria, mark Status: Shipped, note deviations
```

Steps 1–3 are cheap and go in one file. Do not skip straight to 4 for anything larger than a bug fix — that is precisely where spec-driven development earns its keep.

## Rules

- **The spec describes behaviour, not implementation.** "The user can filter spells by one or more tags" — not "add a `tags` column".
- **Acceptance criteria are testable.** If you cannot write a Playwright assertion for it, rewrite it.
- **Non-goals are as important as goals.** They are what stops an agent gold-plating.
- **Amend the spec when reality diverges.** A spec that no longer matches what was built is worse than none. Record the deviation and why.
- **One spec per feature.** If it needs three, it is three features.

## Naming

`NNN-kebab-case-name.md`, numbered sequentially: `001-spell-tagging.md`.

## Index

| #   | Feature                                                                                        | Status                        | Phase |
| --- | ---------------------------------------------------------------------------------------------- | ----------------------------- | ----- |
| 001 | Combat tracker                                                                                 | **Withdrawn 2026-09-22**      | —     |
| 002 | [Map POI persistence](./002-map-poi-persistence.md)                                            | Shipped 2026-08-01            | 3     |
| 003 | [Real relations](./003-real-relations.md)                                                      | Superseded by 004             | 3     |
| 004 | [World model](./004-world-model.md)                                                            | Shipped 2026-08-08            | 3     |
| 005 | [Place repositioning](./005-place-repositioning.md)                                            | Shipped 2026-08-07            | 3     |
| 006 | [Factions the DM can author](./006-factions.md)                                                | Shipped 2026-08-10            | 3     |
| 007 | [The world is described but not drawn](./007-placement-backlog.md)                             | Shipped 2026-08-10 — 2 gaps   | 3     |
| 008 | [Entity location reference](./008-entity-location-reference.md)                                | Shipped 2026-08-08            | 3     |
| 009 | [Zones as areas](./009-zones-as-areas.md)                                                      | Shipped 2026-08-13            | 3     |
| 010 | [Deleting a place](./010-deleting-a-place.md)                                                  | Shipped 2026-08-13            | 3     |
| 011 | [Cross-entity search](./011-cross-entity-search.md)                                            | Shipped 2026-08-17            | 3     |
| 012 | [Publishing and internet exposure](./012-publishing-and-internet-exposure.md)                  | Deferred by the DM 2026-09-30 | 3     |
| 013 | [Campaign management](./013-campaign-management.md)                                            | Closed 2026-08-19 — shipped   | 4     |
| 014 | [The calendar and the timeline](./014-calendar-and-timeline.md)                                | Shipped 2026-09-18            | 4     |
| 015 | [Map grids, scale and measurement](./015-map-grid-and-scale.md)                                | Shipped 2026-08-20            | 4     |
| 016 | [The place popover](./016-place-popover.md)                                                    | Shipped 2026-08-27            | 4     |
| 017 | [One pool of unplaced places](./017-one-unplaced-pool.md)                                      | Shipped 2026-09-09            | 4     |
| 018 | [Game systems — one world, several rule sets](./018-game-systems.md)                           | Shipped 2026-10-01            | 4     |
| 019 | [Formatted text](./019-formatted-text.md)                                                      | Shipped 2026-09-19            | 5     |
| 020 | [Images on records](./020-record-images.md)                                                    | Shipped 2026-09-19            | 5     |
| 021 | [Daggerheart: domains, cards, classes, subclasses](./021-daggerheart-domains-and-classes.md)   | Shipped 2026-09-19            | 4     |
| 022 | [Accounts, roles, and campaign visibility](./022-accounts-roles-and-party-visibility.md)       | Done 2026-10-01               | 5     |
| 023 | [One question when deleting a place](./023-one-question-when-deleting-a-place.md)              | Shipped 2026-09-24            | 4     |
| 024 | [Polygon area footprints](./024-polygon-area-footprints.md)                                    | Shipped 2026-09-30            | 4     |
| 025 | [Typed coordinates for a place](./025-typed-coordinates.md)                                    | Shipped 2026-09-22            | 4     |
| 026 | [Create a place without leaving the flow](./026-create-a-place-without-leaving-the-flow.md)    | Shipped 2026-09-30            | 4     |
| 027 | [Daggerheart: ancestries and communities](./027-daggerheart-ancestries-and-communities.md)     | Shipped 2026-10-01            | 4     |
| 028 | [Daggerheart: adversaries and environments](./028-daggerheart-adversaries-and-environments.md) | Shipped 2026-10-01            | 4     |
| 029 | [Daggerheart: weapons, armor and loot](./029-daggerheart-weapons-armor-and-loot.md)            | Shipped 2026-10-01            | 4     |
| 030 | [Daggerheart: campaign management](./030-daggerheart-campaign-management.md)                   | Shipped 2026-10-01            | 4     |
| 031 | [Encounter builder](./031-encounter-builder.md)                                                | Shipped 2026-10-02            | 4     |
| 032 | [Several campaigns in one system](./032-several-campaigns-in-one-system.md)                    | Shipped 2026-10-14            | 4     |

Feature ideas live in [`../ROADMAP.md`](../ROADMAP.md) until they are ready for a spec.

**001 was withdrawn on 2026-09-22** along with `docs/domain/5e-combat.md`: play-time
tools are out of scope (ROADMAP, _Explicitly not planned_). The number is not
reused, so nothing that cites SPEC-001 in an older document points at a different
feature.

**042 was never used:** the PWA/offline draft that took the number was dropped
by the DM on 2026-12-17 before merging (ROADMAP, _Explicitly not planned_), so
place aliases are SPEC-043.
| 033 | [Export and import the setting](./033-export.md) | Shipped 2026-12-16 | 5 |
| 034 | [Lighthouse (Core Web Vitals) checks in CI](./034-lighthouse-in-ci.md) | Shipped 2026-12-16 | 5 |
| 035 | [A design system: "Pergamena e inchiostro"](./035-design-system.md) | Shipped 2026-12-09 | 5 |
| 036 | [The campaign's current day](./036-campaign-current-day.md) | Shipped 2026-12-11 | 5 |
| 037 | [Top-header navigation and the page structure from the design critique](./037-navigation-and-page-structure.md) | Shipped 2026-12-11 | 5 |
| 038 | [The design-critique fixes SPEC-037 left](./038-remaining-design-critique-fixes.md) | Shipped 2026-12-16 | 5 |
| 039 | [Session notes and the campaign's notes](./039-session-and-campaign-notes.md) | Shipped 2026-12-17 | 4–5 |
| 040 | [The quick-reference panel](./040-quick-reference-panel.md) | Shipped 2026-12-17 | 4 |
| 041 | [Search aliases](./041-search-aliases.md) | Shipped 2026-12-17 | 5 |
| 043 | [Search aliases for places](./043-place-search-aliases.md) | Shipped 2026-12-17 | 5 |
| 044 | [A UI kit by family and features by domain](./044-ui-kit-and-features.md) | Shipped 2026-12-19 | 2 |
| 045 | [View as the players](./045-view-as-players.md) | Shipped 2026-12-23 | 5 |
