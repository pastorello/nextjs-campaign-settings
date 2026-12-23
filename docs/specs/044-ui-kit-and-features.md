# SPEC-044: A UI kit by family and features by domain

- **Status:** Shipped 2026-12-19 — agreed 2026-12-18 (#528), T1–T23e in #529–#572
- **Date:** 2026-12-18
- **Phase:** 2 (quality, permanent)
- **Related:** [ADR-0030](../adr/0030-components-by-family-features-by-domain.md), [ADR-0021](../adr/0021-storybook-for-ui-components.md), [ADR-0022](../adr/0022-semantic-colour-tokens-in-theme.md), SPEC-035, SPEC-037, SPEC-038

---

## 1. Problem

The DM notices a handful of rough edges — a loading button that drops focus mid-save, a select that shows its first option as if it were chosen, a form error that only appears at the top of the page, controls smaller than a fingertip on a tablet. Behind them sits a structural cause: `app/ui/` mixes the reusable pieces (buttons, dialogs, fields) with thirty domain folders, so the same widget is written several times and a fix in one copy never reaches the others.

An audit on 2026-12-18 (the [plan](https://claude.ai/artifact/EEUWvgA8eb3TpYFpADwBhe), approved by the DM the same day) found:

| #   | Defect                                                                                               | Where                                          |
| --- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| D1  | Every text input is submitted as `name="label"`; the `name`/`id` the registry passes are ignored     | `forms/inputs/TextInput.tsx`                   |
| D2  | The modal paints two backdrops; its width classes sit on a wrapper that does not size the panel      | `components/Modal.tsx`                         |
| D3  | `BaseButton` without `onClick` silently becomes `type="submit"`; its `type` prop is never read       | `buttons/BaseButton/index.tsx`                 |
| D4  | A loading button becomes `disabled` and loses focus instead of staying focusable with `aria-busy`    | `buttons/BaseButton/index.tsx`                 |
| D5  | `aria-pressed` on a link, which the link role does not allow                                         | `buttons/BaseButton/index.tsx`                 |
| D6  | `<div>` inside `<button>`                                                                            | `BaseButton`, `Select` trigger                 |
| D7  | An empty `Select` shows the first option's label                                                     | `forms/inputs/Select/index.tsx`                |
| D8  | No field carries `aria-invalid` or `aria-describedby` to its own error                               | every `forms/inputs/*`                         |
| D9  | The sign-in error is not announced                                                                   | `login-form.tsx`                               |
| D10 | Targets below 44 px: buttons 32/40 px, inputs 32 px, the row "⋯" 36×40                               | `getCSSClasses.ts`, `TextInput`, `ActionsMenu` |
| D11 | "Annulla" on the 18 create pages is a button calling `router.push()`, i.e. navigation without a link | `app/[locale]/dashboard/[system]/admin/*/new`  |

## 2. Goal

Every reusable piece of UI exists once, in `app/components/<family>/`, with lint rules that keep it that way; every domain component lives in `app/features/<domain>/`; D1–D11 are fixed.

## 3. Non-goals

- No visual redesign. SPEC-035's parchment direction stays; only control heights change (D10).
- The metadata layer (ADR-0003) is not reopened. `PageMeta`, `PageType`, `pageMetaFields` and the per-type `controlComponents` registry stay; the registry's resolution code is split, not replaced.
- `app/modules/maps/components/{map,ui}/**` (vendored, "unused is not dead") is out of scope.
- `app/lib/definitions/**` keeps its names; the _Entity/Page/Item → record_ rename covers UI components only.
- No Postgres column renames.

## 4. User stories

- As a DM on a tablet, I want every control large enough to tap so that I do not hit the neighbouring one.
- As a DM using the keyboard, I want a saving button to keep focus and announce that it is busy.
- As a DM who made a mistake in a form, I want the field itself to tell me what is wrong.

## 5. Behaviour

Copy, flows and accessible names stay as they are, except where a defect above changes them. Rules R1–R7 and the base-kit contract are those of the plan; the repository-specific choices, accepted by the DM on 2026-12-18:

1. **Select.** Forms use a native `<select>` styled with `appearance: base-select` where the browser supports it; the headless UI Listbox remains only for multiple selection and grouped options. An empty value shows the placeholder (D7).
2. **Comments.** No narrative or spec references in `app/components/**` (at most a one-line TSDoc). Rationale comments stay allowed in `app/features/**`.
3. **Sizes.** Interactive controls are at least 44 px (`--control-height`); a large button is 56 px.
4. **Icons.** One library, `lucide-react`; the hand-drawn `Icon` and `@heroicons/react` go.
5. **Dialogs** are a native `<dialog>`; the header's account menu is a `popover="auto"` disclosure; row menus stay an ARIA menu.
6. **Errors** show under their field (`aria-invalid`, `aria-describedby`) and in the summary at the top, whose entries link to the field.

## 6. Data model changes

None.

## 7. Metadata changes

None. `InputComponent`'s resolution of a `PageMeta` into control props moves into one resolver per control type (Split Phase); the declarations do not change.

## 8. Acceptance criteria

Per PR:

- [ ] Behaviour unchanged except for the defect the PR names; existing tests green without changing what they check
- [ ] Keyboard: Tab, Enter/Space, Esc, visible focus, focus returned to the opener, on every touched component
- [ ] Zero axe violations in the touched stories
- [ ] The lint baseline and the `jscpd` duplicate count do not rise, and reach zero in the migrated area
- [ ] No client component imports a `server-only` module
- [ ] Structure and behaviour in separate commits; the PR names the smells removed and the refactorings used
- [ ] About 400 changed lines, renames excluded
- [ ] Before/after screenshots at 1280 and 390 px for a visual change

Overall:

- [x] D1–D11 each have a regression test
- [x] `app/ui/` no longer exists
- [x] The ratchet baseline file is deleted and every new rule is an error

## 9. Implementation plan

The folder mapping, the kit choices and the glossary are in [ADR-0030](../adr/0030-components-by-family-features-by-domain.md). Work goes from the most used flow outwards: record lists and cards, then forms, then the header, then the map.

**Risks**

- `appearance: base-select` is Chromium-only today; other browsers show the native control, which is accessible but plainer.
- 171 `BaseButton` call sites: migrated by Parallel Change, never in one PR.
- Moving ~250 files touches every import. Each move is a pure `git mv` commit so the diff shows no new logic.

## 10. Task breakdown

One PR each, merged before the next starts (AGENT_WORKFLOW).

- [x] **T0** — This spec, ADR-0030, CLAUDE.md rule 4 and "Where things live", ARCHITECTURE §4.
- [x] **T1** — Lint tooling as a ratchet: `eslint-plugin-better-tailwindcss` (canonical and known classes), stricter `jsx-a11y`, `react/button-has-type`, a `summary`-as-popup ban, `no-restricted-imports` for `app/components/`, `max-lines` 150/80, boolean naming — all errors, with today's violations in ESLint's bulk-suppressions file `eslint-suppressions.json` (a fix must `pnpm lint:prune`; an unused suppression fails). `jscpd` at 5.43% duplicated lines and `knip --max-issues 10` on `app/ui` (2 since T18), both in CI's static job. The feature-to-feature import ban lands with T21, when `app/features/` exists.
- [x] **T2** — Canonical classes: `--fix` of class names only (82 classes in 47 files; `size-*`, `p-*`, `z-1000`…, `text-base/relaxed`, `has-data-full-height:`). The six unit tests that asserted the old spelling (`h-10 w-10`, `h-full`) assert the canonical one.
- [x] **T3** — `import "server-only"` in every Prisma module that is not a `"use server"` module: 124 modules under `app/lib/{data,auth,connections}`, pinned by `app/lib/connections/serverOnlyGuard.test.ts`. Vitest aliases `server-only` to its empty entry (unit tests import server modules directly); `db:import` runs `tsx --conditions=react-server`. Route handlers and the seed are left as they are.
- [x] **T4** — Characterisation tests for `BaseButton`, `Modal`, `TextInput`, `Select`, `PageForm`, `AccountMenu`: a `characterisation (SPEC-044 T4)` block in each test file (`Modal.test.tsx` and `AccountMenu.test.tsx` are new). Tests named after a defect (D1–D8) pin today's wrong behaviour on purpose; the task that fixes it changes that test in its behaviour commit.
- [x] **T5** — `buttons/Button`, `ButtonLink`, `DownloadLink` beside `BaseButton` (D3–D6, D10). One class map in `buttons/partials/buttonClasses.ts`, the six variants unchanged; sizes `md` (44 px) and `lg` (56 px). A toggle passes the native `aria-pressed`, which also draws the selected look. `isPending` keeps the button focusable (`aria-busy`, `aria-disabled`, clicks ignored). Storybook and story coverage now scan `app/components`.
- [x] **T6–T8** — Migrate the button call sites, one area per PR.
  - [x] T6: record lists, forms, accounts, dashboard, Daggerheart lists, pins, import, buttons (26 files). Mapping: `to` → `ButtonLink`, `to` + `download` → `DownloadLink`; no `onClick` → `type="submit"` (the implicit submit made explicit); `Loading` → `isPending`, `Disabled` → `disabled`; every old size → `md`, an icon-only button → `size="icon"` (44 × 44). Icons stay the hand-drawn `Icon` until T17.
  - [x] T7: campaigns (22 files), same mapping as T6.
  - [x] T8: geography, calendar, map (21 files). A month link with no month to go to is a disabled `Button` instead of a link that cannot be followed.
- [x] **T9** — Remove `BaseButton`, `ButtonState`, `getCSSClasses` (and `ButtonVariant`, now the kit's union type). `IconType` and `ButtonSize` stay in `buttons/BaseButton/` because the hand-drawn `Icon` still reads them; T17 removes them with it.
- [x] **T10** — `overlays/Dialog` on `<dialog>` (D2): `showModal()` while mounted, `closedby="any"` for Esc and a click outside (both arrive as `cancel`), focus back to the opener on unmount, content-sized up to 25 rem (`sm`) or 56.25 rem (`md`). `Modal` keeps its API as an adapter over it until its call sites move. jsdom has no `showModal()`, so `vitest.setup.ts` stands in for it; jsdom also does not make the page inert behind the dialog, so a test looks its controls up inside the dialog.
- [x] **T11** — Remove `ModalButton`'s switch: `EditRecordDialog` takes the form as children.
- [x] **T12** — `forms/Field` and the controls (D1, D7, D8); per-type resolvers. Split in three PRs:
  - [x] **T12a** — `components/forms/Field` and `components/forms/TextInput`; the registry's text control is an adapter over them, submits under its field's name and id (D1), and carries its own error as `aria-invalid` + description (D8 for text). `EntityForm` hands each field its resolved error.
  - [x] **T12b** — Native `components/forms/Select` for single choice (D7); the Listbox stays for multiple selection and groups, and shows the placeholder when empty too. Selects that had no name now carry one (the table header filters, the adventure ladder's status).
  - [x] **T12c** — `forms/TextArea` and `forms/Checkbox` (native `input type="checkbox"`, label beside it) in the kit; the registry's textarea, checkbox, rich text and image controls take `name`/`id`/`error` and mark themselves invalid, described by the error (D8 for the rest). The rich-text editor is a `contenteditable`, so it keeps its own `aria-labelledby` label instead of `Field`.
  - [x] **T12d** — One resolver per control type out of `InputComponent` (split from T12c, 2026-12-18, to keep each PR one concern): `app/ui/forms/inputs/controlResolvers/`, one `Record<ControlType, ControlResolver>`.
- [x] **T13** — `components/forms/FormActions` (cancel as a ghost button first, the action on the right, per SPEC-037 §5.5; the DM confirmed one order for every form, 2026-12-18) replaces the 23 hand-written action rows and `InlineRowFormButtons`; `features/records/ConfirmDeleteForm` replaces `PageForm` in the 11 delete confirmations; `BespokeFormErrorSummary` is folded into `FormErrorSummary` as its `meta` prop.
- [x] **T14** — `features/records/NewRecordPage` wraps the 17 create pages (the audit counted 18; `admin/*/new` has 17): it hands the record form, through `RecordFormHandlers`, a `cancelHref` back to the list and a save that returns there, so "Annulla" is a link (D11) and the ten `New*Form` client wrappers are gone. `FormActions` takes `cancelHref`.
- [x] **T15** — `labels/Tag` with `tone` (`ornament`, `muted`, `fear`; pill-shaped, `isUppercase`), `typography/Eyebrow` (Cinzel small caps, tracking unified at 0.12em, `as` for `p`/`span`/headings/`dt`), the `focus-ring` utility in `global.css`. Tag replaced six hand-rolled chips and the unused `app/ui/components/Tag`; Eyebrow replaced `DataCard`'s `dataLabelClass` and four ad-hoc label strings; `focus-ring` replaced the 14 offset-1/offset-2 outline trios. The outlines on the accent (`outline-on-accent`) and the zero-offset ones inside tight cells (calendar grid, mobile nav rows, view switch, sign-out row) stay as they are.
- [x] **T16** — `overlays/DisclosureMenu`: a `button` with `popovertarget` and a `popover="auto"` panel placed by CSS anchor positioning (the invoker is the implicit anchor; `align` start/end), closing when its `dismissKey` changes. The account menu uses it, so its hand-written outside-click, Escape and focus-return code is gone; `e2e/account-menu.spec.ts` covers what only trusted input exercises (Escape, light dismiss, focus back, closing on a followed link). The sign-in error sits in a `role="alert"` region that is there before the error (D9). The map's vendored and popover handlers stay for T23.
- [x] **T17** — One icon library: every `@heroicons/react` import (46 icons in 25 files) moved to its `lucide-react` counterpart, the hand-drawn `Icon` with `IconType` and `ButtonSize` became lucide chevrons, and `@heroicons/react` left `package.json` and Storybook's `UI_DEPENDENCIES`. Lucide's `…Icon`-suffixed exports are used so no name shadows `Link` or `Map`. Lucide draws at stroke 2 where heroicons drew at 1.5: the only visible change.
- [x] **T18–T20** — Move the kit to `app/components/<family>/<Component>/` (renames only).
  - [x] **T18** — 18 domain-free components, with their tests and stories, to `feedback/` (`EmptyState`, `Spinner`, `Toaster`), `navigation/` (`Pagination`, `TabNav`, `OnThisPage`), `cards/` (`Card`, `DataCard`), `layout/` (`DetailLayout`, `FilterBar`), `data-display/ItemMeta`, `images/` (`RecordThumbnail`, `RecordDisplayImage`), `icons/CampaignSettingsLogo`, `typography/` (`PageHeader`, `SectionTitle`, `Ornament`) and `forms/FormSection`. Names and exports unchanged; the renames the plan's map proposes (`Toolbar`, `DescriptionItem`, `Thumbnail`, `Logo`) are left for a later pass, so this PR is moves alone. `knip` now covers `app/components/` and `app/features/` too, ignores types used in their own file (a kit's prop types are its API) and its ceiling drops from 10 to 2. Labels still read through `next-intl` inside `Spinner`, `Pagination`, `FilterBar` and `TabNav`: lifting them to props is a behaviour change, not a move.
  - [x] **T19** — The `Modal` adapter is inlined: its 30 call sites render `overlays/Dialog` directly (the open condition moves to the caller, `onClose` replaces `setIsOpen(false)`, `"small"` becomes `"sm"`), and `Modal` with its story and test is deleted. `ActionsMenu` moves to `overlays/ActionsMenu` (it stays a headless UI `Menu`: its items are actions).
  - [x] **T20** — The metadata-driven form machinery leaves `app/ui/forms/` for `app/features/records/forms/` (same inner layout: `EntityForm`, `inputs/`, `controlResolvers/`, `richText/`), with `FormErrorSummary`, which reads `pageMetaFields`, so it is a feature rather than the plan's `components/forms`. `FileDropZone`, which knows no domain, goes to `components/forms/FileDropZone`. `FormSection`'s story composes the kit's `Field` + `TextInput`, since a kit story may not import a feature.
- [x] **T21–T22** — Move domains to `app/features/<domain>/` and the shell to `features/app-shell/` (renames only).
  - [x] **T21a** — The record list machinery to `app/features/records/`: `list/` (`EntityList`, `EntityLibrary`, `LibraryRow`, `RowActionsMenu`, `AlsoKnownAs`, `ListPage`, `AdminListHeader`, `SortButton`, `SortableHeader`, `skeletons`), `filters/` (`search`, `SelectButtonery`, `ResetSearchButton`, and `FilterBar`, back from T18's `components/layout`: its only use is a record list's filters and it reads its label through `next-intl`) and `dialogs/DeleteRecordDialog`.
  - [x] **T21b** — The domains: `spells`, `magic-items` (was `magicitems`), `npc`, `deities`, `factions`, `treasures` to `app/features/<domain>/`; the eleven `dh*` folders to `app/features/daggerheart/<domain>/` (`adversaries`, `ancestries`, `armor`, `classes`, `communities`, `domain-cards`, `domains`, `environments`, `loot`, `subclasses`, `weapons`) and `daggerheart/` to `daggerheart/shared/`; `geography/` with `AssignLocationButton`, `AssignLocationModal` and `LocationFilterControl` to `app/features/geography/`. The two source-scanning tests now read repo-root paths (`alsoKnownAsCoverage`) and every UI root (`noDarkClasses`), so a move cannot quietly shrink what they check.
  - [x] **T21c** — The remaining domain folders keep their names under `app/features/`: `campaigns`, `calendar`, `pins`, `sessionMentions`, `richText`, `search`, `import`, `accounts`. Comments and `ARCHITECTURE.md` paths that named the old folders now name the new ones; the closed specs keep their history.
  - [x] **T22** — The last of `app/ui/` and the folder itself: the header, navigation, switchers and account menu to `app/features/app-shell/`; the overview cards, `NextSessionCard` and `RecentlyUpdated` to `app/features/dashboard/`; `login-form` to `app/features/auth/LoginForm`; `global.css`, `fonts.ts`, the Foundations story and the `dark:` scan to `app/styles/`. Storybook's `UI` root became `Styles`; the ESLint Tailwind entry point, knip, story coverage and the docs follow. The generic hooks stay in `app/lib/hooks/` (most are record or campaign hooks, not generic).
- [x] **T23** — Split `WorldMap.tsx` and `PlacePopover.tsx`; delete the baseline; every rule an error.
  - [x] **T23a** — Every `<button>` states its `type` (41 suppressions gone, `react/button-has-type` no longer in the baseline). All were `type="button"` — test doubles and the map's control buttons — except the sign-out row, which submits its form and says `type="submit"`.
  - [x] **T23b** — Boolean props renamed to `is*`/`has*`/`should*` (35 suppressions gone): e.g. `Card` `isFeatured`/`isCompact`, `ActionsMenu` items `isDanger`/`isDownload`, the switchers' `isNative`, the shell's `isPlayer`, `Select` `shouldKeepOrder`, `EntityForm` `isDisabledUntilEdited`, and `FormField.isTall`, which reaches the long-text controls through a spread. Renamed with the TypeScript language service, locals included; stories' `args` (typed through a mapped type the rename does not follow) fixed from the compiler's errors. Two names stay, listed in the rule's filter: `fear` (a Prisma column the Daggerheart feature forms mirror) and `success` (the DELETE route handlers' answer).
  - [x] **T23c** — `WorldMap.tsx` and `PlacePopover.tsx` split.
    - [x] `PlacePopover` (572 lines, out of the baseline): anchoring and dismissal in `hooks/usePopoverAnchor`, keyboard focus in `hooks/usePopoverFocus`, what it reads off its target in `describePopoverTarget`, and three parts with their stories — `PlacePopoverDetails` (+ header), `PlacePopoverActions` (+ "Apri mappa", one `ActionButton` for the five identical entries) and `PlacePopoverDialogs`. The four open/closed booleans became one `openDialog`, since only one dialog is ever open.
    - [x] `WorldMap` (892 lines, out of the baseline): the props in `worldMapProps`, the hook wiring in `hooks/useWorldMap` over `hooks/useWorldMapBase`, with new hooks for the panels (`useWorldMapPanels`: one `openDialog` instead of four booleans), the landmark actions, map-click placement, adding a place and the place list; each part's props read off that state in `worldMapParts`/`poiPanelProps`. Four parts with their stories: `WorldMapControls` (now holding the measuring readout too), `WorldMapDialogs`, `WorldMapZoneEditor` and `WorldMapContextMenu` (`hideAddPlace` → `isAddPlaceHidden`). `WorldMap.tsx` is the layout, 97 lines; `WorldMap.test.tsx` passes unchanged.
  - [x] **T23d** — The remaining long files and functions (32 files, 78 functions when T23c merged), one area per PR; then the feature-to-feature import ban.
    - [x] Calendar views (24 suppressions gone): `TodayPanel` is `useCampaignToday` (optimistic save and rollback) plus `TodaySummary` (date, light, sky), `TodayStepper`, `TodayConditions` (temperature, environment, weather) and `TodaySetDate`; `MonthGrid` keeps the table, with the roving focus in `useMonthGridFocus`, the cell in `MonthGridDay`, its event text in `MonthGridEventLabel` and the shared types in `monthGridTypes`; `WorldDateInput` keeps the fieldset, with the draft in `useWorldDateDraft`, the props in `worldDateInputProps`, and `WorldDateNumberField`, `WorldDateSystemSelect`, `WorldHourSelect` and `WorldDatePreview`.
    - [x] Calendar forms, lists and pages (62 suppressions gone): `DateSystemsPanel` → `useDateSystemActions` + `DateSystemRow`; `DateSystemForm` → `useDateSystemDraft` + `NameListFieldset` (months and weekdays were two copies); `EventList` → `EventListItem`; `CurrentDayForm` and `MoonReferenceForm` share `WorldDayDialog` (they were two copies; the today dialog's Annulla is now `FormActions`' like every form's, per T13); `CampaignEventForm` → `EventOwnerSelects`; `WorldHistoryEventForm`'s four link selects are one list. Shared for the inline lists still to come: `records/dialogs/ConfirmDeleteDialog` and `app/lib/hooks/usePendingDelete`. The two calendar pages read through `fetchDisplayDateSystems`, the campaign one through `loadCampaignCalendarMonth`/`loadCampaignCalendarList`, with its header in `CampaignCalendarHeader`.
    - [x] Campaign lists (40 suppressions gone): the scene, creature and loot lists were three copies of one shell and are now `records/list/OrderedRowList` (add, edit in place, move, delete after a confirmation; `section` and `nested` variants), with `RowActions` for a row's buttons, `components/buttons/MoveButtons` and `app/lib/hooks/useReorder` (six copies of the move code). Each row as read has its own part: `SceneSummary` (+ `SceneRules`, `SceneRows`), `SceneCreatureSummary` (+ `CreatureCountControls`), `LootSummary`; the diary is `SessionNoteItem` + `SessionNoteEntry`, which now keeps its own "Leggi" state; the adventure ladder's row is `AdventureLadderRow`, which saves its own status.
    - [x] Campaign forms, panels and pages (73 suppressions gone): the loot, creature, scene, adventure and diary forms keep one draft object each, with its rules in a pure module (`lootDraft`, `sceneCreatureDraft`, `sceneDraft`, `adventureInfoDraft`, `sessionNoteDraft`, each with a unit test; loot's two one-link rules are now one `chooseLink`) and their system-specific fields in a part (`LootSystemFields`, `SceneCreatureRulesFields`, `SceneRulesFields`, `AdventureTargetFields`, `SessionNoteInputs` + `SessionNoteWorldDay`); `CampaignForm` saves through `useSaveCampaign`; `CampaignPlayers` → `useMembershipChange`; `BudgetPanel` → `budgetRows`; the player's `PlayerDiary` reuses `SessionNoteEntry` (read-only, `headingLevel` 2). The adventure page reads through `loadAdventureOptions`, the campaign page through `loadCampaignPage`, with its parts in `campaignPageViews`/`campaignTabViews` beside it.
    - [x] Geography, map controls (35 suppressions gone): the grid panel remounts its form on each open (`GridConfigForm`) and picks the scale through `GridScaleSelect`; the overlay's lines come from `gridLines` in `grid.ts`; the measure tool's Leaflet session is `measureSession`; the place list filters through `mapPlaceFilter` and renders `MapPlaceRows` + `UnplacedPlaceTitles`; the upload goes through `uploadPlaceMap`; the explorer's stack is `usePlaceStack`; the popover's entity list loads and detaches through `usePlaceEntities`.
    - [x] Geography, dialogs (39 suppressions gone; geography has none left): both removal dialogs share `useRemovalImpact` and `RemovalDialogActions` (now `FormActions`, so cancel is the ghost button every form uses), with their choices in `PlaceRemovalChoices` / `LandmarkRemovalChoices` and the place's state in `usePlaceRemoval`; the zone panel mounts `ZoneEditForm` per open (draft in `zoneDraft`, write in `useSaveZoneDetails`, parts `ZoneDetailsFields` + `ZoneAreaControls`); the location picker's choice is `useLocationChoice` over `locationOptions`; attaching from the map starts in `EntityPickerDialog`; reveals go through `usePlaceReveals`; the NPC/deity assign actions live once in `assignLocationActions`.
    - [x] Records lists (26 suppressions gone): the admin list loads through `loadEntityList` and renders `EntityListTable` / `EntityListCards` (one row-props shape, translator passed down so the list stays one async boundary), `EntityListRowActions` and `EmptyEntityList`; the public library's 17-case switch became loader tables (`libraries/fiveELibraries`, `libraries/daggerheartLibraries`) whose `LibrarySection` says what to resolve around each library; `SortableHeader`'s options come from `headerFilterOptions`; `LibraryRow` composes its controls in `useRowControls`.
    - [x] Records inputs, rich text, import, search (36 suppressions gone): the toolbar's buttons are one `toolbarActions` table read through `selectToolbarState`, with arrow-key focus from `app/lib/hooks/useRovingFocus`; the record-link picker searches through `useRecordLinkSearch`; the editor and its sync effects live in `useRichTextEditor`; the image input checks `localImageRefusal` before `uploadRecordImage`; the import form's steps are `useImportSteps`, rendered by `ImportProblems` and `ImportSummaryCard` (+ `ImportSummaryLists`); search results are `SearchResultGroup` + `SearchResultRow` over `searchDomainOrder`, whose heading namespaces are a closed union instead of a switch.
    - [x] Accounts, app shell, sign-in, overview, quick reference, `FileDropZone` (11 suppressions gone): an account row's three dialogs are `AccountEditDialog` / `AccountPasswordDialog` / `AccountDeleteDialog`, each mounted per open, all running through `useAccountMutation`; the DM's and the sign-up's account forms share `AccountCredentialsFields`; the own-account page is `OwnNameForm` + `OwnPasswordForm`; the login inputs are one `LoginField`; the mobile drawer renders `MobileNavSections` of `MobileNavLink`; `NextSessionCard` → `NextSessionFacts` + `NextSessionLinks`; the quick-reference shell → `QuickReferenceButton` + `useQuickReferenceKey`; the drop zone's drag handling is `useFileDrop`, and the zone is a `role="group"` instead of a static element with handlers.
    - [x] Daggerheart (13 suppressions gone): the class features, each subclass tier and the adversary and environment lists are all `shared/InlineOrderedList` now (the two feature lists were copies of its shell), which runs on the campaign lists' `useReorder` and `usePendingDelete` through `useInlineRows` and draws `RowActions`; `usePendingDelete` takes a `false` from a delete that announced its own refusal (the last class feature). The class form's first feature is `DhClassFirstFeatureFields` + `useDhClassCreate`; the class page's side card is `DhClassDataCard`; both stat blocks share `StatBlockLine`, `StatBlockFeatures` and `StatBlockLinks`, and the adversary's numbers are `DhAdversaryNumbers`.
    - [x] Record cards (6 suppressions gone; the baseline is now empty): a card reads each field through `app/lib/hooks/useFieldDisplay` (`show(field)` instead of the meta, the value and the translator at every line); the spell card's details are one column table; the NPC's faction link is `NpcFactionLink`; the NPC's and the deity's location are one `geography/PlacementControls`; the deity's opened body is `DeityCardDetails`.
    - [x] Feature-to-feature import ban: `eslint/featureImportBan.mjs` (+ test), domain features vs shared features as recorded in ADR-0030's follow-up notes; zero violations when it landed.
  - [x] **T23e** — `eslint-suppressions.json` deleted (empty since the record cards), with the `lint:prune` script and its mentions; every rule an error; D2 gained its own regression test in `Dialog.test.tsx`; §11 Outcome.

## 11. Outcome

Shipped on 2026-12-19, one day after the spec was agreed, in 45 PRs (#528–#572), each merged at green CI before the next began.

- **Ratchet (T1–T4, #529–#532).** The rules landed as errors with a bulk-suppressions baseline, `jscpd` and `knip` in CI's static job; canonical classes and `server-only` followed, then characterisation tests pinning D1–D8 as they were.
- **Kit (T5–T17, #533–#548).** `Button`/`ButtonLink`/`DownloadLink` replaced `BaseButton` at every call site; native `Dialog` replaced `Modal` and `ModalButton`; `Field`, `TextInput`, `Select`, `TextArea`, `Checkbox` and one resolver per control type replaced the registry's controls; `FormActions`, `ConfirmDeleteForm`, `NewRecordPage`, `Tag`, `Eyebrow`, `focus-ring`, `DisclosureMenu`; lucide as the one icon library. D1–D11 are fixed, each with a regression test.
- **Moves (T18–T22, #549–#555).** `app/ui/` is gone: the domain-free kit lives in `app/components/<family>/`, everything that knows a domain in `app/features/<domain>/`, the styles in `app/styles/`.
- **Size and names (T23a–d, #556–#571).** Every button states its type; booleans read `is*`/`has*`/`should*`; `WorldMap` and `PlacePopover` were split; the remaining 32 long files and 78 long functions were split area by area into hooks, pure modules and parts with stories, which also merged copies (one `OrderedRowList`, one `InlineOrderedList`, one `useReorder`, one `usePendingDelete`). The feature-to-feature import ban landed at zero violations, with the domain/shared split recorded in ADR-0030.
- **Close (T23e, #572).** The baseline, empty since #570, is deleted with its `lint:prune` script; every rule is a plain error.

Left out when the spec shipped: the plan's renames for moved kit pieces, and the labels four kit components still read through `next-intl` (T18), since lifting them is behaviour work, not a move.

**Follow-up, 2026-12-23 (renames).** `ItemMeta` is `data-display/DescriptionItem`, `RecordThumbnail` is `images/Thumbnail`, `RecordDisplayImage` is `images/DisplayImage` and `CampaignSettingsLogo` is `icons/Logo`; no behaviour changes. `FilterBar` keeps its name: the plan's `Toolbar` was for a generic `layout/` piece, but T21a moved it to `features/records/filters/`, where it holds only a record list's filters and is labelled so.

**Follow-up, 2026-12-23 (labels).** `Spinner`, `FileDropZone`, `Logo` and `Pagination` take their copy through props, so nothing in `app/components/` reads the catalogues, and ESLint now refuses `next-intl` there. The copy on screen is unchanged. Two features supply it where several callers share it: `records/list/ListPagination` (a Client Component, because the page label is a function a Server Component cannot pass) and `geography/MapFileDropZone`. Nothing of the plan is left open.
