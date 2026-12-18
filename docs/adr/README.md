# Architecture Decision Records

An ADR captures **one architecturally significant decision**: what was decided, why, what was rejected, and what it costs. Code shows the outcome; the ADR preserves the reasoning, which is the part you lose otherwise.

## When to write one

Write an ADR when a decision:

- is hard or expensive to reverse (data model, auth model, framework, ORM)
- introduces a pattern others must follow
- rejects an obvious alternative for a non-obvious reason
- you will have forgotten the reasoning for in three months

Do **not** write one for routine implementation choices, naming, or anything a code comment covers.

## How

1. Copy `TEMPLATE.md` to `NNNN-short-title.md` with the next number.
2. Status starts as `Proposed`; move to `Accepted` once agreed.
3. Never edit an accepted ADR's decision. Supersede it: write a new ADR and mark the old one `Superseded by ADR-NNNN`.
4. Link it from the code or doc it affects.

## Index

| #                                                               | Title                                                                   | Status   | Date       |
| --------------------------------------------------------------- | ----------------------------------------------------------------------- | -------- | ---------- |
| [0001](./0001-record-architecture-decisions.md)                 | Record architecture decisions                                           | Accepted | 2026-07-22 |
| [0002](./0002-testing-stack.md)                                 | Use Vitest and Playwright for testing                                   | Accepted | 2026-07-22 |
| [0003](./0003-metadata-driven-domain-configuration.md)          | Metadata-driven domain configuration                                    | Accepted | 2026-07-22 |
| [0004](./0004-server-actions-over-rest-api.md)                  | Server Actions over a REST API layer                                    | Accepted | 2026-07-22 |
| [0005](./0005-english-identifiers.md)                           | English identifiers in code, Italian in the UI                          | Accepted | 2026-07-22 |
| [0006](./0006-bilingual-ui.md)                                  | Bilingual UI (it + en), single-language content                         | Accepted | 2026-07-22 |
| [0007](./0007-message-key-resolution-boundary.md)               | Resolve message keys at the render boundary                             | Accepted | 2026-07-30 |
| [0008](./0008-map-image-storage.md)                             | Map images on a local volume, served with auth                          | Accepted | 2026-08-06 |
| [0009](./0009-world-tree-as-one-polymorphic-table.md)           | The world as one polymorphic `poi` tree                                 | Accepted | 2026-08-07 |
| [0010](./0010-entity-location-as-stored-reference.md)           | An entity's location as a stored reference                              | Accepted | 2026-08-08 |
| [0011](./0011-inline-collections-outside-the-metadata-layer.md) | Ordered inline collections outside the metadata layer                   | Accepted | 2026-08-18 |
| [0012](./0012-placement-writes-the-tree-edge.md)                | Placement writes the tree edge                                          | Accepted | 2026-09-04 |
| [0013](./0013-game-systems.md)                                  | Game systems as a dashboard URL segment and per-system catalogues       | Accepted | 2026-09-11 |
| [0014](./0014-corrected-revalidate-paths-behind-a-helper.md)    | Corrected `revalidatePath` calls behind a single helper                 | Accepted | 2026-09-17 |
| [0015](./0015-time-as-a-universal-day-number.md)                | Time as a universal day number                                          | Accepted | 2026-09-18 |
| [0016](./0016-formatted-text-as-sanitised-html.md)              | Formatted text as a sanitised HTML fragment, edited with Tiptap         | Accepted | 2026-09-19 |
| [0017](./0017-record-images.md)                                 | Record images: `imageId` per owner, `sharp`, WebP, authenticated route  | Accepted | 2026-09-19 |
| [0018](./0018-daggerheart-features-one-table-per-owner.md)      | Daggerheart features in one table per owner                             | Accepted | 2026-09-19 |
| [0019](./0019-polygon-geometry-from-small-libraries.md)         | Polygon geometry from small, single-purpose libraries                   | Accepted | 2026-09-30 |
| [0020](./0020-roles-in-the-session-and-four-guards.md)          | Carry the role in the session, check it fresh, guard at four boundaries | Accepted | 2026-09-30 |
| [0021](./0021-storybook-for-ui-components.md)                   | Storybook for the UI components, run as Vitest browser tests            | Accepted | 2026-11-05 |
| [0022](./0022-semantic-colour-tokens-in-theme.md)               | Semantic colour tokens in `@theme`, enforced by a ratcheting lint rule  | Accepted | 2026-12-08 |
| [0023](./0023-lighthouse-ci-with-lhci.md)                       | Lighthouse in CI with `@lhci/cli`, signed in through Playwright         | Accepted | 2026-12-16 |
| [0024](./0024-fflate-for-the-setting-archive.md)                | `fflate` writes and reads the setting archive                           | Accepted | 2026-12-16 |
| [0025](./0025-parallel-sharded-ci-with-docs-only-skip.md)       | A parallel, sharded CI pipeline that skips documentation-only PRs       | Accepted | 2026-12-16 |
| [0026](./0026-session-note-mentions-as-a-derived-table.md)      | Store a session note's mentions as a derived table, rewritten on save   | Accepted | 2026-12-17 |
| [0029](./0029-search-aliases-as-one-text-column.md)             | Search aliases as one nullable text column, one alias per line          | Accepted | 2026-12-17 |
| [0030](./0030-components-by-family-features-by-domain.md)       | Reusable components by family, domain components by feature             | Accepted | 2026-12-18 |
