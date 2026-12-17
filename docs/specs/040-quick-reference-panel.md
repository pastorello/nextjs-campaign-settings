# SPEC-040: The quick-reference panel

- **Status:** Shipped 2026-12-17 — drafted the same day; the DM answered all six questions of §9 the same morning, and T1–T5 shipped the same day (§11).
- **Date:** 2026-12-17
- **Phase:** 4 (`docs/ROADMAP.md`, "Quick-reference panel. Pinned spells and items, one keystroke away.")
- **Related:** [SPEC-011](./011-cross-entity-search.md) (search and its `/` shortcut), [SPEC-019](./019-formatted-text.md) (record links: a `(domain, id)` pair that renders as plain text once its record is gone), [SPEC-018](./018-game-systems.md) (the system dimension), [SPEC-022](./022-accounts-roles-and-party-visibility.md) (roles, `requireDm()`), [SPEC-037](./037-navigation-and-page-structure.md) (the two-row header), [SPEC-038](./038-remaining-design-critique-fixes.md) (the shared compendium row, `LibraryRow`), SPEC-042 (PWA and offline, drafted in parallel). No ADR of its own: the `(domain, recordId)` pin follows ADR-0026 (§6).

---

## 1. Problem

While preparing a session the DM works on one page — an adventure, a scene, an NPC — and keeps going back to the same handful of records: the three spells the villain casts, the magic item the party is about to find, the NPC who will meet them at the gate, the adversary a Daggerheart fight is built around. Today each look-up is a trip: leave the page, open the list, type the name in the toolbar's search or the header's, expand the row, read, come back. The page being edited is gone for the length of that trip, and the trip is the same one, for the same few records, every time.

Nothing in the app remembers which records the DM keeps going back to. Search (SPEC-011) finds any record by name but forgets it as soon as the page changes; formatted-text links (SPEC-019) lead to a record, but only from the text they sit in, and they leave the page too.

**Prep, not play.** ROADMAP's _Explicitly not planned_ draws the line at whether a feature is used while designing the world or while playing in it. This panel reads records the DM already wrote; it rolls nothing, tracks no turn and holds no state of a fight. Reading a spell at the table is the same act as reading it at the desk, and PWA/offline (SPEC-042) already treats reading at the table as in scope. The panel is specified as a prep tool and stays one (§3).

## 2. Goal

A DM can pin any spell, magic item, NPC, deity, faction or Daggerheart catalogue record, order the pins by hand, and read them all in a panel that opens over the current page with one key, without leaving it.

## 3. Non-goals

- **No play-time state.** The panel shows records; it does not count spell slots, uses, charges, hit points or anything else that changes during play. Do not grow it into a tracker (ROADMAP, _Explicitly not planned_).
- **No editing from the panel.** A pinned record is read there; "Modifica" leads to its list page, as everywhere else.
- **No campaign material.** Campaigns, adventures, scenes, creatures and loot rows are the DM's private working material and the page being prepared, not a reference; they are not pinnable (the same line AGENT_WORKFLOW draws for search). Places are not pinnable either: a place is read on its map, which the panel cannot hold.
- **Not for players.** The DM's answer (2026-12-17): it is a DM tool. A player has no pin toggle, no header button and no shortcut, and every pin action refuses a player (§5.5).
- **No folders, tags, named sets or per-campaign pin lists.** One list per account per game system (§5.4). If one list proves too coarse, that is a follow-up spec.
- **No search inside the panel.** The cap (§5.4) keeps the list short enough to scan; finding an unpinned record is what search is for.
- **No new rule content.** The panel draws the same cards the list pages draw, from the same rows; nothing here adds SRD or rulebook text (CLAUDE.md, 2026-09-11).
- **No offline behaviour of its own.** Whether the panel works without a connection is SPEC-042's question, not this one's.

## 4. User stories

- As a DM, I want to pin a spell, an NPC or an adversary from its list so that I can read it again later without looking for it.
- As a DM, I want to open my pinned records with one key from any page so that I never leave the adventure I am writing.
- As a DM, I want to put my pins in the order I will need them so that the first one I read is at the top.
- As a DM, I want to unpin a record from the panel itself so that the list stays the handful I actually need.
- As a DM preparing a Daggerheart campaign, I want my Daggerheart pins and my 5e pins kept apart so that the panel only shows what I pinned for the current system.
- As a DM, I want a pinned record I deleted to disappear from the panel rather than show a broken entry.

## 5. Behaviour

### 5.1 What can be pinned

The DM's answer (2026-12-17) widened the roadmap's "spells and items" to the records a DM reads while preparing:

| System      | Pinnable domains                                                                                                 |
| ----------- | ---------------------------------------------------------------------------------------------------------------- |
| 5e          | spells, magic items, NPCs, deities, factions                                                                     |
| Daggerheart | domain cards, weapons, armor, loot (the catalogue, `dhLoot`), adversaries, environments, NPCs, deities, factions |

NPCs, deities and factions belong to the world, not to a system (SPEC-018), so the same NPC can be pinned in both systems' lists; each pin lives in the list of the system that was current when it was pinned (§5.4). Adding a domain later is one entry in the pinnable list (§7), not a schema change.

### 5.2 Pinning, unpinning and ordering

1. Every row of a pinnable list page (`LibraryRow`, SPEC-038, or the admin table's row menu where a domain has no `LibraryRow`) carries a pin toggle: an outline pin when unpinned, a filled pin in the accent when pinned. Its accessible name says what it will do — "Fissa nel riferimento rapido" / "Togli dal riferimento rapido" — and it is `aria-pressed`. _T3 (2026-12-17): at the cap the toggle is `aria-disabled` rather than `disabled`, so it stays focusable and its tooltip can be read._
2. Pressing it pins or unpins at once, with no confirmation and no toast: the icon change is the feedback, and a mistaken pin is undone by pressing again. A new pin goes to the bottom of the list.
3. A search result (SPEC-011) for a pinnable domain carries the toggle too, so a DM can find and pin without opening the list page.
4. In the panel each row has its own unpin toggle and two order controls, "Sposta in alto" and "Sposta in basso", the same pair the Daggerheart feature lists already use (`moveUp`/`moveDown`), so ordering works by keyboard and on a phone without drag and drop. The first row has no "up", the last no "down". The order is saved at once and is the same on every device.
5. **The order is one list, not one per domain.** The DM orders pins by hand (the DM's answer, 2026-12-17), so the panel does not group them by domain; each row shows its domain as a small label beside the name instead (e.g. "Incantesimo", "PNG", "Avversario").

### 5.3 The panel

**Main flow**

1. The DM presses **`p`** anywhere on a dashboard page outside a text field (the DM's choice, 2026-12-17), or the header's "Riferimento rapido" button (a pin icon beside the search, with a count badge when there are pins). Like the search's `/`, it is a single key with no modifier; `P` with Shift held, or with Ctrl, Alt or ⌘, does nothing, so the browser's own shortcuts (⌘P, print) are untouched.
2. A panel slides in from the right edge over the page — a drawer, not a route — 28rem wide on a laptop, full width on a phone. The page underneath keeps its scroll position, its form contents and its focus history; nothing navigates.
3. The panel lists every pin of the current system in the DM's order, each as a collapsed `LibraryRow` with the domain label — the same row as the list page, so the same name, subtitle and thumbnail. Expanding a row shows the record's own card (`SpellCard`, `NpcCard`, the Daggerheart cards…), exactly as on its list page.
4. Focus moves into the panel, on its heading. **Escape**, the close button or `p` again closes it, and focus returns to the element that opened it.
5. The panel stays open across navigation within the dashboard, so a DM can read a spell while clicking through to the next scene. It closes on sign-out and on a system switch (the new system has its own list).
6. Each row has an "Apri nell'elenco" link to the record on its list page (`?query=<name>`, as SPEC-006 links do), which navigates and closes the panel.

**Edge cases**

| Situation                                                                | Expected behaviour                                                                                                                                                     |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No pins in this system                                                   | The panel opens with the design system's `EmptyState`: one line on what pinning is, and where the pin toggle sits. The header button shows no badge.                   |
| `p` is pressed inside an input, textarea, select or the rich-text editor | Nothing happens; the letter is typed. Same rule and same helper as the search's `/` (`isEditable` in `HeaderSearch.tsx`).                                              |
| A modal dialog is open                                                   | The key does nothing; the dialog owns the keyboard. The header button is behind the dialog's backdrop anyway.                                                          |
| The map page                                                             | `p` opens the panel as on every other page, unless the map has a mode of its own that uses `p` (§9, risks); the plan checks and records which wins.                    |
| A pinned record is deleted                                               | Its pin goes with it in the same transaction (§6). A pin whose record is missing for any other reason is skipped when the panel reads, never rendered as an empty row. |
| A pinned record is renamed or edited                                     | The panel shows the current record; it holds no copy.                                                                                                                  |
| The pin cap is reached (§5.4)                                            | The toggle on unpinned rows is disabled, with a tooltip saying the panel is full and to unpin something first. Nothing is pinned silently over the cap.                |
| The same record is pinned in two tabs                                    | Pinning is idempotent: the second pin is a no-op, not an error or a duplicate.                                                                                         |
| Two tabs reorder at once                                                 | The last save wins; the panel shows the saved order on its next read. No merge.                                                                                        |
| The pin or reorder request fails (network, session expired)              | The control returns to its previous state and the app's usual error toast explains; an expired session redirects to sign-in as every action does.                      |
| A player is signed in                                                    | No toggle, no button, no shortcut (§5.5).                                                                                                                              |

### 5.4 Whose pins, how many

- **Pins belong to a DM account and a game system** (the DM's answer, 2026-12-17). A DM's 5e pins and Daggerheart pins are separate lists; switching the system in the header switches the list. Two DMs do not see each other's pins.
- **They are stored on the server**, so the same list, in the same order, is there on the laptop used to prepare and the tablet used at the table. `localStorage` was the rejected alternative: it loses the list on another device or a cleared browser.
- **At most 30 pins per account per system** (agreed 2026-12-17). The panel is a short list by design; past 30 it is a second compendium.

### 5.5 Players

The panel is DM-only (the DM's answer, 2026-12-17). A player sees no pin toggle on any row or search result, no header button, and `p` does nothing for them. Every pin action calls `requireDm()` (ADR-0020), so a player who crafts the request is refused like any other DM-only write; the panel's read is DM-only too.

## 6. Data model changes

One new table. A pin points at a record by `(domain, id)`, the pair SPEC-019's record links already use, because the eleven pinnable tables have no common parent and one foreign key per domain would make every new pinnable domain a migration.

```prisma
// proposed
model pin {
  id        String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId    String   @db.Uuid
  user      users    @relation(fields: [userId], references: [id], onDelete: Cascade)
  /// The game system whose list the pin is in (`5e`, `daggerheart`).
  system    String
  /// The record's domain, from the closed list of pinnable domains (§7).
  domain    String
  /// The record's id in its own table (every pinnable table has an Int id).
  recordId  Int
  /// The DM's order within (userId, system), 1-indexed like every reorder action.
  position  Int
  createdAt DateTime @default(now())

  @@unique([userId, system, domain, recordId])
  @@index([userId, system, position])
}
```

- **As built (T1, 2026-12-17):** `system` holds a `GAME_SYSTEMS` value (`dnd5e`, `daggerheart`), not `5e`; `domain` a `PINNABLE_DOMAINS` value (the `PageType` route segment); and an extra `(domain, recordId)` index serves `deletePinsOf`. Which system a domain may be pinned in is derived from `pagesConfig` (`isPageInSystem`), not restated. `validateAndReorder` became generic over the id type so `reorderPins` can pass uuid pin ids.
- **Backfill:** none; the table starts empty.
- **Reversible:** yes — dropping the table loses only pins.
- **No foreign key to the record.** Integrity is kept in application code instead: each pinnable domain's delete deletes the record's pins in the same transaction (the setting import, SPEC-033, only creates and updates, so it never orphans a pin), and the panel's read skips a pin whose record is absent. A test per pinnable domain pins it, deletes it and asserts the pin is gone. No new ADR: [ADR-0026](../adr/0026-session-note-mentions-as-a-derived-table.md) already weighed one table per domain against a `(domain, recordId)` pair for exactly these tables and chose the pair; ADR-0028 stays unused (§9).
- **Ordering** follows the existing reorder actions: the move is validated and applied in one transaction (`validateAndReorder.ts`), with no `(userId, system, position)` unique index, for the reason CLAUDE.md records for TD-125. Unpinning closes the gap so positions stay contiguous.
- **Export (SPEC-033):** pins are per-account preferences, not setting content; they are left out of the zip and survive an import only where the record ids do.

## 7. Metadata changes

No new `PageMeta` fields: a pin is not a field of the record. The list of pinnable domains, with the systems each belongs to, is one closed list in `app/lib/definitions/` (e.g. `PinnableDomain`), checked by the pin actions' Zod validator, so a client cannot pin a campaign scene, or a Daggerheart adversary into the 5e list, by sending its name. Which card each domain draws in the panel comes from the same per-domain components the list pages use, not from a second mapping. The domain label of §5.2 reuses each domain's existing name in the catalogues.

## 8. Acceptance criteria

- [x] A DM can pin a spell from the spell list, and the toggle shows it pinned after a reload.
- [x] Every domain of §5.1 can be pinned in its system, and no other: the action rejects a campaign, an adventure, a scene, a place, or a domain outside the current system, with a field-level error.
- [x] Pressing `p` on any dashboard page outside a text field opens the panel; pressing it again or Escape closes it, and focus returns to where it was.
- [x] Pressing `p` inside an input, a textarea or the rich-text editor types the letter and does not open the panel; ⌘P / Ctrl+P is left to the browser.
- [x] The panel lists the current system's pins in the saved order, each with its domain label and expandable to the same card its list page shows.
- [x] Moving a pin up or down changes the order, and the new order is there after a reload and on another browser signed in to the same account.
- [x] A new pin appears at the bottom; unpinning leaves the others' order intact.
- [x] Opening and closing the panel on an adventure page with unsaved form input leaves the input as it was.
- [x] Switching the game system shows the other system's pins and never the first's; an NPC pinned in 5e is not in the Daggerheart list unless pinned there too.
- [x] Deleting a pinned record removes its pin; the panel never renders a row for a missing record.
- [x] The 31st pin in one system is refused; the toggle is disabled with an explanation.
- [x] One account's pins are never visible to another account.
- [x] A player sees no toggle, no header button, and `p` does nothing; every pin action refuses a player's session.
- [x] The panel passes the axe gate in its story and in `e2e/a11y.spec.ts`: dialog role, labelled heading, focus trapped while open, `aria-keyshortcuts="p"` on the header button.
- [x] Every new string is in both `messages/it.json` and `messages/en.json`.
- [x] Every new mutation rejects an unauthenticated request
- [x] Every new mutation rejects invalid input with field-level errors
- [x] Coverage has not dropped

## 9. Implementation plan

_Written 2026-12-17, after the DM agreed §1–§8._

**Approach in one paragraph.** The panel is rendered by the `[system]` dashboard layout, which App Router keeps mounted across navigation: a Server Component (`QuickReferencePanel`) reads the DM's pins and their records once per layout render and draws each card with the domain's own card component, and a small client shell (`QuickReferenceDrawer`) only owns open/closed, focus and the `p` key. Pin, unpin and reorder are Server Actions that call `revalidateDashboard` (ADR-0014), so the layout re-renders with the new list in the action's response; no client fetch, no card shipped as data, and so none of the server/client boundary risk SPEC-011 hit in #165. The cost is up to 30 records read on each full layout render, at most one query per pinned domain.

**Files touched, in order**

| #   | File                                                                                                                          | Change                                                                                                                                                                                                                                                    |
| --- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `prisma/schema.prisma`, a new migration                                                                                       | The `pin` model of §6, `users.pins` back-relation.                                                                                                                                                                                                        |
| 2   | `app/lib/definitions/types/PinnableDomain.ts`, `app/lib/config/pins/pinnableDomains.ts`                                       | The closed list of §5.1 as `PageType` values, each with the systems it may be pinned in; `PIN_CAP = 30`.                                                                                                                                                  |
| 3   | `app/lib/data/pins/pinRecord.ts`, `unpinRecord.ts`, `reorderPins.ts`, `fetchPinnedKeys.ts`, `fetchPins.ts`, `deletePinsOf.ts` | Server Actions (`requireDm()`, Zod on `(system, domain, recordId)`, cap, idempotent pin, gap-closing unpin, reorder through `validateAndReorder`) and reads (the pinned-key set for toggles; the ordered pins with their records, skipping missing ones). |
| 4   | the eleven `app/lib/data/<domain>/delete<Domain>ById.ts`                                                                      | Delete the record and `deletePinsOf(tx, domain, id)` in one `$transaction`.                                                                                                                                                                               |
| 5   | `app/ui/pins/PinToggle.tsx` (+ story, test)                                                                                   | The `aria-pressed` toggle of §5.2, disabled at the cap.                                                                                                                                                                                                   |
| 6   | the pinnable domains' list pages and `*Library.tsx` / `*Card.tsx` (`LibraryRow` `actions`)                                    | Pass the pinned-key set down; draw `PinToggle` for a DM only.                                                                                                                                                                                             |
| 7   | `app/ui/pins/QuickReferencePanel.tsx`, `QuickReferenceDrawer.tsx`, `PinnedRow.tsx` (+ stories, tests)                         | The panel of §5.3: ordered rows with domain label, card, unpin, move up/down, "Apri nell'elenco", `EmptyState`.                                                                                                                                           |
| 8   | `app/[locale]/dashboard/[system]/layout.tsx`, `app/ui/dashboard/DashboardHeader.tsx`, `HeaderSearch.tsx`                      | Mount the panel for a DM; the header button with badge and `aria-keyshortcuts="p"`; `isEditable` moves to a shared helper both shortcuts use.                                                                                                             |
| 9   | `app/ui/search/CrossEntitySearchResults.tsx`                                                                                  | `PinToggle` on results of a pinnable domain (§5.2.3).                                                                                                                                                                                                     |
| 10  | `messages/it.json`, `messages/en.json`                                                                                        | Every string, in both.                                                                                                                                                                                                                                    |
| 11  | `e2e/quick-reference.spec.ts`, `e2e/a11y.spec.ts`                                                                             | The end-to-end path and the axe check of the open panel.                                                                                                                                                                                                  |
| 12  | `docs/ARCHITECTURE.md`, `docs/PROJECT_STATE.md`                                                                               | The `pin` table and the layout-mounted panel.                                                                                                                                                                                                             |

**Risks**

- **Delete paths are many** — eleven. A test per pinnable domain pins a record, deletes it and asserts no pin is left; the read also skips a missing record, so a missed path costs a stale row in the table, never a broken panel or a wrong count shown (the cap counts only rows whose record exists).
- **The layout re-renders the panel on every full layout render**, not only when it is open. Bounded at 30 records; if a Lighthouse budget (SPEC-034) moves on the three measured pages, the fallback is to read the records only once the drawer has been opened, behind a `Suspense` boundary.
- **`p` is a letter.** The app has no other single-letter shortcut. The map's own keyboard handlers (`MapMeasureTool`, `useMapContextMenu`) listen only for Escape, so `p` does not collide there; Escape with the panel open closes the panel first and stops the event, so the measure tool is left running.
- **The calendar's month grid** handles arrow keys on focused day cells only; `p` on a focused cell opens the panel, which is the intended behaviour.

**Decisions — the DM's answers, 2026-12-17**

1. **Domains:** spells, magic items, NPCs, deities, factions, the four Daggerheart catalogues, adversaries and environments (§5.1). _The answer read "PNG di vita"; this spec reads it as "PNG, divinità" (NPCs and deities). Correct it here if that was wrong._
2. **Key:** `p`, single key, no modifier (§5.3). The proposal was `.`; the DM preferred a letter that says what it opens.
3. **Storage:** on the DM's account, server-side (§5.4).
4. **Order:** by hand, with up/down controls, one list across domains (§5.2).
5. **Cap:** 30 per system (§5.4).
6. **Players:** no; DM-only (§5.5).

## 10. Task breakdown

Each task is one PR, branched from `main` and merged before the next starts.

- [x] **T1 — The `pin` table and its actions.** Items 1–3 of §9: schema and migration, `PinnableDomain`, the five data functions and `deletePinsOf`. No UI. _(test: unit tests for each action — unauthenticated and player refused, a domain outside the list or the system refused with a field error, idempotent pin, 31st pin refused, unpin closes the gap, reorder rejects a foreign or duplicate id; `fetchPins` returns the DM's order and skips a missing record.)_
- [x] **T2 — Deleting a record removes its pins.** Item 4. _(test: one per pinnable domain — pin, delete, no pin left; a delete that fails leaves the pin.)_ Done 2026-12-17: each of the eleven deletes runs `prisma.$transaction([<table>.delete, deletePinsOf(prisma, domain, id)])`; `app/lib/data/pins/deleteRemovesPins.test.ts` drives all eleven from one table keyed by `PinnableDomain`, so a twelfth pinnable domain fails to compile there until its delete is covered.
- [x] **T3 — The pin toggle on every list.** Items 5, 6 and the list half of 10. _(test: `PinToggle` story and play test; a player's list page renders no toggle; E2E: pin a spell, reload, still pinned.)_
- [x] **T4 — The panel, the header button and `p`.** Items 7, 8, the rest of 10, 11, 12: open, read, expand, unpin, move up/down, "Apri nell'elenco", empty state, system switch, focus return. _(test: stories with axe; unit test of the key guard; E2E for §8's panel criteria including unsaved form input surviving open/close; a11y spec on the open panel.)_ Done 2026-12-17, as built: `QuickReferencePanel` (server) reads through `fetchPinnedEntries`, which reads each pin's record with its domain's own list reader cut to one row (`?id=`, as SPEC-033's single-record export does) — so one query per pin rather than per domain, bounded at 30 — plus the extras that domain's row needs on its list page (an NPC's or deity's place, a faction's roster), once per pinned domain. Each row is the list page's own row (`PinnedRow`): the six Daggerheart libraries' rows became `<Domain>Row` components for it, and `LibraryRow` now lays itself out with a container query so its controls wrap under the name in the 28rem drawer. The panel's controls replace the pin toggle through `PinsContext`. `isEditable` moved to `app/lib/utils/keyboard/`, beside `isQuickReferenceKey`. The drawer is a Headless UI modal dialog, so while it is open the page behind is inert: "stays open across navigation" (§5.3.5) holds for back and forward, not for clicking the page through it. The map uses no `p` of its own, so `p` opens the panel there too. The E2E for unsaved input uses the campaign page's add-adventure form.
- [x] **T5 — Pinning from search, and close.** Item 9, then §8 ticked and §11 written. _(test: search results show the toggle on pinnable domains only; E2E pin from `/search`.)_ Done 2026-12-17 (#518): the search page mounts `ResolvedPins` with no domain, and `PIN_DOMAIN_OF_SEARCH` names the list page's domain of each pinnable search group.

## 11. Outcome

Shipped on 2026-12-17, the day it was agreed, in five PRs, one per task:

- **T1 (#509) — the `pin` table and its actions.** One additive migration; `pinRecord`, `unpinRecord` and `reorderPins` (`requireDm()`, Zod, the cap of 30 per system counted on live records only) and the two reads.
- **T2 (#511) — deleting a record removes its pins.** Each of the eleven deletes runs the record's delete and `deletePinsOf` in one transaction.
- **T3 (#512) — the toggle on every list.** `ResolvedPins` → `PinsProvider` → `PinsContext`, so `LibraryRow` draws `PinToggle` without importing the Server Actions.
- **T4 (#517) — the panel, the header button and `p`.** A Headless UI modal drawer mounted by the `[system]` layout, each pin drawn with its list page's own row.
- **T5 (#518) — pinning from search.** The results of the eleven pinnable domains carry the toggle; places and the other Daggerheart groups do not.

Deviations and things left out:

- The drawer is a modal dialog, so while it is open the page behind is inert: "stays open across navigation" (§5.3.5) holds for back and forward, not for clicking the page through it (T4).
- The panel reads each pin's record with one query per pin, not one per domain as §9 planned, bounded at 30 (T4).
- §9 decision 1 still reads the DM's "PNG di vita" as "PNG, divinità"; nobody has corrected it.
