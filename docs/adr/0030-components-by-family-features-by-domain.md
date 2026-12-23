# ADR-0030: Reusable components by family, domain components by feature

- **Status:** Accepted
- **Date:** 2026-12-18
- **Deciders:** the DM
- **Related:** [SPEC-044](../specs/044-ui-kit-and-features.md), [ADR-0003](./0003-metadata-driven-domain-configuration.md), [ADR-0021](./0021-storybook-for-ui-components.md), [ADR-0022](./0022-semantic-colour-tokens-in-theme.md)

## Context

`app/ui/` holds 251 components in 36 folders. Six are reusable kinds (`buttons`, `components`, `containers`, `forms`, `typography`, `icons`), thirty are domains, and seven files sit at its root. `components/` is a grab-bag: it holds `Spinner` and also `EntityList`, a Server Component that reads Prisma. `buttons/ModalButton` imports every domain form. The same chip, label and input class strings are written by hand in several files, and the rules that should keep them single (canonical classes, button types, layer boundaries) are enforced by review only.

The project already has the pieces a structure needs: Storybook with axe as a gate (ADR-0021), semantic tokens with a ratcheting lint rule (ADR-0022), and a habit of shipping new checks at today's level and tightening them later.

## Decision

We will put every piece of UI that knows no domain in `app/components/<family>/<Component>/index.tsx`, where the family names what it is (`buttons`, `forms`, `cards`, `labels`, `images`, `icons`, `feedback`, `overlays`, `navigation`, `layout`, `data-display`, `typography`), and every component that knows a domain in `app/features/<domain>/`, with the app shell in `features/app-shell/` and the metadata-driven list and form machinery in `features/records/`. Lint rules forbid `components/` from importing `features/`, server modules or server actions, and forbid one feature from importing another; modules that touch Prisma without being Server Actions start with `import "server-only"`.

## Alternatives considered

### Keep `app/ui/` and tidy it in place

Cheapest to do, and the import paths stay. Rejected because the problem is the missing boundary, not the folder name: without a place that is by definition domain-free, a lint rule has nothing to protect, and the grab-bag grows back.

### Organise by domain only (`app/ui/<domain>/` including its own buttons and fields)

Keeps everything about spells in one place. Rejected because it is how the duplicate widgets appeared: each domain grew its own chip and its own input.

### Adopt a component library (shadcn/ui, react-aria-components) wholesale

Would bring a tested kit. Rejected for the kit as a whole: SPEC-035's look is already built on Tailwind tokens and headless UI, and swapping the base would be a redesign. A library stays possible per component where the pattern is hard (a combobox).

## Consequences

**Positive**

- A fix to a control reaches every use.
- The kit can be shown and tested in Storybook with no database and no stubs.
- Lint, not review, holds the boundaries.

**Negative**

- Every import path in the UI changes once. Mitigated by moving in pure-rename commits, one family or domain per PR.
- Two top-level folders instead of one to learn.

**Neutral / follow-up work**

- CLAUDE.md rule 4 now names `app/features/records/forms/` as the generic form machinery and `app/components/forms/` as the controls; it is amended in the same PR as this ADR, and its paths are updated again when the files actually move (SPEC-044 T18–T22).
- The _Entity / Page / Item / Record_ vocabulary of the UI converges on **record**; `PageMeta` and `PageType` keep their names.
- **2026-12-19 (SPEC-044 T23d), how "one feature may not import another" is drawn:** `eslint/featureImportBan.mjs` splits `app/features/` in two. _Domain_ features (accounts, auth, campaigns, daggerheart, dashboard, deities, factions, import, magic-items, npc, spells, treasures) may not import each other. _Shared_ features, which every domain page composes (app-shell, calendar, geography, pins, records, richText, search, sessionMentions), may be imported by any feature but may not import a domain. The two registries that map each domain to its component (`pins/PinnedRow.tsx`, `records/list/libraries/`) and tests are exempt. A flat ban was weighed and rejected: it would have to forbid a campaign from showing a world date or a card from showing its place on the map, which are what those features are for. The ban landed at zero violations; a new feature goes in one of the two lists.
- **2026-12-23, the kit reads no catalogue:** `app/components/` takes its copy through props, already translated; `next-intl` is refused there by the same ESLint block that refuses features and server modules. The feature that renders a kit component reads the catalogue, through a small wrapper when many callers share the same copy (`records/list/ListPagination`).

### Glossary

| Product (IT)                               | Code (EN)                             |
| ------------------------------------------ | ------------------------------------- |
| Scheda, voce                               | `record`                              |
| Elenco (admin) / compendio (pubblico)      | `RecordList` / `RecordLibrary`        |
| Oggetto magico                             | `magicItem` (folder `magic-items`)    |
| PNG                                        | `npc`                                 |
| Luogo, zona, punto di riferimento          | `place`, `zone`, `landmark`           |
| Diario di sessione / Note di campagna      | `sessionNote` / `campaignNote`        |
| Consultazione rapida, fissati              | `quickReference`, `pin`               |
| Filtro a chip                              | `FilterChips` (was `SelectButtonery`) |
| Barra Salva/Annulla                        | `FormActions` (was `PageForm`)        |
| Domini Daggerheart (classe, ascendenza, …) | `features/daggerheart/<domain>/`      |

## Revisit when

A component is needed by two features and fits no family; or the kit grows past what one Storybook sidebar can show and needs its own package.
