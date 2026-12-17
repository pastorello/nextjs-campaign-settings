# SPEC-040: The quick-reference panel

- **Status:** Draft
- **Date:** 2026-12-17
- **Phase:** 4 (`docs/ROADMAP.md`, "Quick-reference panel. Pinned spells and items, one keystroke away.")
- **Related:** [SPEC-011](./011-cross-entity-search.md) (search and its `/` shortcut), [SPEC-019](./019-formatted-text.md) (record links: a `(domain, id)` pair that renders as plain text once its record is gone), [SPEC-018](./018-game-systems.md) (the system dimension), [SPEC-022](./022-accounts-roles-and-party-visibility.md) (roles, `getVisibilityScope()`), [SPEC-037](./037-navigation-and-page-structure.md) (the two-row header), [SPEC-038](./038-remaining-design-critique-fixes.md) (the shared compendium row, `LibraryRow`), SPEC-042 (PWA and offline, drafted in parallel)

---

## 1. Problem

While preparing a session the DM works on one page — an adventure, a scene, an NPC — and keeps going back to the same handful of compendium records: the three spells the villain casts, the magic item the party is about to find, the Daggerheart domain cards a recurring adversary leans on. Today each look-up is a trip: leave the page, open the spell list, type the name in the toolbar's search or the header's, expand the row, read, come back. The page being edited is gone for the length of that trip, and the trip is the same one, for the same five records, every time.

Nothing in the app remembers which records the DM keeps going back to. Search (SPEC-011) finds any record by name but forgets it as soon as the page changes; formatted-text links (SPEC-019) lead to a record, but only from the text they sit in, and they leave the page too.

**Prep, not play.** ROADMAP's _Explicitly not planned_ draws the line at whether a feature is used while designing the world or while playing in it. This panel reads records the DM already wrote; it rolls nothing, tracks no turn and holds no state of a fight. Reading a spell at the table is the same act as reading it at the desk, and PWA/offline (SPEC-042) already treats reading at the table as in scope. The panel is specified as a prep tool and stays one (§3).

## 2. Goal

A DM can pin any spell, magic item or Daggerheart catalogue record, and read every pinned record in a panel that opens over the current page with one key, without leaving it.

## 3. Non-goals

- **No play-time state.** The panel shows records; it does not count spell slots, uses, charges, hit points or anything else that changes during play. Do not grow it into a tracker (ROADMAP, _Explicitly not planned_).
- **No editing from the panel.** A pinned record is read there; "Modifica" leads to its list page, as everywhere else.
- **No campaign material.** Campaigns, adventures, scenes, creatures and loot rows are the DM's private working material and the page being prepared, not a reference; they are not pinnable (the same line AGENT_WORKFLOW draws for search).
- **No folders, tags, named sets or per-campaign pin lists.** One list per account per game system (§5.4). If one list proves too coarse, that is a follow-up spec.
- **No manual reordering.** Pins are listed in the order they were pinned, newest last (§9, Q4).
- **No search inside the panel.** The cap (§5.4) keeps the list short enough to scan; finding an unpinned record is what search is for.
- **No new rule content.** The panel draws the same cards the list pages draw, from the same rows; nothing here adds SRD or rulebook text (CLAUDE.md, 2026-09-11).
- **No offline behaviour of its own.** Whether the panel works without a connection is SPEC-042's question, not this one's.

## 4. User stories

- As a DM, I want to pin a spell from its list so that I can read it again later without looking for it.
- As a DM, I want to open my pinned records with one key from any page so that I never leave the adventure I am writing.
- As a DM, I want to unpin a record from the panel itself so that the list stays the handful I actually need.
- As a DM preparing a Daggerheart campaign, I want my Daggerheart pins and my 5e pins kept apart so that the panel only shows what the current system can use.
- As a DM, I want a pinned record I deleted to disappear from the panel rather than show a broken entry.

## 5. Behaviour

### 5.1 What can be pinned

The compendium domains of the current game system, i.e. the read-only reference records a DM looks up rather than the page being prepared:

| System      | Pinnable domains                                             |
| ----------- | ------------------------------------------------------------ |
| 5e          | spells, magic items                                          |
| Daggerheart | domain cards, weapons, armor, loot (the catalogue, `dhLoot`) |

NPCs, deities, factions, Daggerheart adversaries and environments are **not** in the first cut; whether they belong is open (§9, Q1). Adding a domain later is one entry in the pinnable list (§7), not a schema change.

### 5.2 Pinning and unpinning

1. Every row of a pinnable list page (`LibraryRow`, SPEC-038) carries a pin toggle among its `actions`: an outline pin when unpinned, a filled pin in the accent when pinned. Its accessible name says what it will do — "Fissa nel riferimento rapido" / "Togli dal riferimento rapido" — and it is `aria-pressed`.
2. Pressing it pins or unpins at once, with no confirmation and no toast: the icon change is the feedback, and a mistaken pin is undone by pressing again.
3. The same toggle appears at the top of each card in the panel (§5.3), where it can only unpin.
4. A search result (SPEC-011) for a pinnable domain carries the toggle too, so a DM can find and pin without opening the list page.

### 5.3 The panel

**Main flow**

1. The DM presses **`.`** (full stop) anywhere on a dashboard page outside a text field, or the header's "Riferimento rapido" button (a pin icon beside the search, with a count badge when there are pins). The key choice is open (§9, Q2).
2. A panel slides in from the right edge over the page — a drawer, not a route — 28rem wide on a laptop, full width on a phone. The page underneath keeps its scroll position, its form contents and its focus history; nothing navigates.
3. The panel lists every pin of the current system, grouped by domain in the order of §5.1, each as a collapsed `LibraryRow` — the same row as the list page, so the same name, subtitle and thumbnail. Expanding a row shows the record's own card (`SpellCard`, the Daggerheart cards…), exactly as on its list page.
4. Focus moves into the panel, on its heading. **Escape**, the close button or the same key again closes it, and focus returns to the element that opened it.
5. The panel stays open across navigation within the dashboard, so a DM can read a spell while clicking through to the next scene. It closes on sign-out and on a system switch (the new system has its own list).
6. Each row has a "Apri nell'elenco" link to the record on its list page (`?query=<name>`, as SPEC-006 links do), which navigates and closes the panel.

**Edge cases**

| Situation                                                                    | Expected behaviour                                                                                                                                                     |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No pins in this system                                                       | The panel opens with the design system's `EmptyState`: one line on what pinning is, and where the pin toggle sits. The header button shows no badge.                   |
| The key is pressed inside an input, textarea, select or the rich-text editor | Nothing happens; the character is typed. Same rule and same helper as the search's `/` (`isEditable` in `HeaderSearch.tsx`).                                           |
| A modal dialog is open                                                       | The key does nothing; the dialog owns the keyboard. The header button is behind the dialog's backdrop anyway.                                                          |
| A pinned record is deleted                                                   | Its pin goes with it in the same transaction (§6). A pin whose record is missing for any other reason is skipped when the panel reads, never rendered as an empty row. |
| A pinned record is renamed or edited                                         | The panel shows the current record; it holds no copy.                                                                                                                  |
| The pin cap is reached (§5.4)                                                | The toggle on unpinned rows is disabled, with a tooltip saying the panel is full and to unpin something first. Nothing is pinned silently over the cap.                |
| The same record is pinned in two tabs                                        | Pinning is idempotent: the second pin is a no-op, not an error or a duplicate.                                                                                         |
| The pin request fails (network, session expired)                             | The toggle returns to its previous state and the app's usual error toast explains; an expired session redirects to sign-in as every action does.                       |
| A player opens the panel                                                     | See §5.5.                                                                                                                                                              |

### 5.4 Whose pins, how many

- **Pins belong to an account and a game system.** A DM's 5e pins and Daggerheart pins are separate lists; switching the system in the header switches the list. Two DMs do not see each other's pins.
- **They are stored on the server**, so the same list is there on the laptop used to prepare and the tablet used at the table. `localStorage` was the alternative (SPEC-031 keeps its party size there); it loses the list on another device or a cleared browser, which is the case this feature most needs to survive. Open for the DM to confirm (§9, Q3).
- **At most 30 pins per account per system.** The panel is a short list by design; past 30 it is a second compendium. The number is a proposal (§9, Q5).

### 5.5 Players

A player reads every compendium page (SPEC-022), so a player can pin and use the panel the same way, over the records their visibility scope already lets them read. Every read of a pinned record goes through `getVisibilityScope()`, so the panel can never show a player a field or record their list page would not. Whether players get the panel at all is open (§9, Q6); dropping them is removing one guard, not a redesign.

## 6. Data model changes

One new table. A pin points at a record by `(domain, id)`, the pair SPEC-019's record links already use, because the six pinnable tables have no common parent and one foreign key per domain would make every new pinnable domain a migration.

```prisma
// proposed
model pin {
  id        String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId    String   @db.Uuid
  user      users    @relation(fields: [userId], references: [id], onDelete: Cascade)
  /// The game system the record belongs to (`5e`, `daggerheart`): the list a pin is in.
  system    String
  /// The record's domain, from the closed list of pinnable domains (§7).
  domain    String
  /// The record's id in its own table (every pinnable table has an Int id).
  recordId  Int
  createdAt DateTime @default(now())

  @@unique([userId, domain, recordId])
  @@index([userId, system])
}
```

- **Backfill:** none; the table starts empty.
- **Reversible:** yes — dropping the table loses only pins.
- **No foreign key to the record.** Integrity is kept in application code instead: each pinnable domain's delete action (and the setting import's replace, SPEC-033) deletes the record's pins in the same transaction, and the panel's read skips a pin whose record is absent. A test per pinnable domain pins it, deletes it and asserts the pin is gone. Whether this deserves an ADR or is covered by SPEC-019's precedent is for the plan.
- **Export (SPEC-033):** pins are per-account preferences, not setting content; they are left out of the zip and survive an import only where the record ids do.

## 7. Metadata changes

No new `PageMeta` fields: a pin is not a field of the record. The list of pinnable domains is one closed list in `app/lib/definitions/` (e.g. `PinnableDomain`), checked by the pin actions' Zod validator, so a client cannot pin a campaign scene by sending its domain name. Which card each domain draws in the panel comes from the same per-domain components the list pages use, not from a second mapping.

## 8. Acceptance criteria

- [ ] A DM can pin a spell from the spell list, and the toggle shows it pinned after a reload.
- [ ] Pressing `.` (or the agreed key) on any dashboard page outside a text field opens the panel; pressing it again or Escape closes it, and focus returns to where it was.
- [ ] Pressing the key inside an input, a textarea or the rich-text editor types the character and does not open the panel.
- [ ] The panel lists the current system's pins grouped by domain, each expandable to the same card its list page shows.
- [ ] Opening and closing the panel on an adventure page with unsaved form input leaves the input as it was.
- [ ] Switching the game system shows the other system's pins and never the first's.
- [ ] Unpinning from the panel removes the row at once and the list page's toggle shows it unpinned.
- [ ] Deleting a pinned record removes its pin; the panel never renders a row for a missing record.
- [ ] The 31st pin in one system is refused; the toggle is disabled with an explanation.
- [ ] A campaign, adventure or scene cannot be pinned: the action rejects any domain outside the pinnable list with a field-level error.
- [ ] One account's pins are never visible to another account.
- [ ] A player's panel shows only records and fields their list pages show (if §9 Q6 keeps players).
- [ ] The panel passes the axe gate in its story and in `e2e/a11y.spec.ts`: dialog role, labelled heading, focus trapped while open, `aria-keyshortcuts` on the header button.
- [ ] Every new string is in both `messages/it.json` and `messages/en.json`.
- [ ] Every new mutation rejects an unauthenticated request
- [ ] Every new mutation rejects invalid input with field-level errors
- [ ] Coverage has not dropped

## 9. Implementation plan

_Fill in after the sections above are agreed._

**Files touched, in order**

| #   | File | Change |
| --- | ---- | ------ |
| 1   | …    | …      |

**Risks**

- **The panel's tree is client-side but its cards are Server Components today.** Rendering a `SpellCard` inside a drawer that survives navigation probably means fetching the expanded record on demand (as search's excerpt does) rather than shipping every card up front. The plan must choose and test it against the server/client boundary failure SPEC-011 hit (#165).
- **Delete paths are many.** Every pinnable domain's delete action and the import's replace must clean pins; missing one leaves an orphan the read hides but the table keeps.
- **The key collides with nothing today** (`/` is search; the map's shortcuts are scoped to the map), but the map's keyboard handling (`keyboardActivation.ts`, the measure tool) must be checked so `.` is not swallowed or doubled on the map page.

**Open questions — for the DM, before this spec is Agreed**

1. **Which domains?** The roadmap says "spells and items". The draft reads that as 5e spells and magic items plus the four Daggerheart catalogues (§5.1). Should NPCs, deities, factions, adversaries or environments be pinnable too?
2. **Which key?** Proposed: `.` — one key, unused, same rule as `/` for search. Alternatives: `p`, or a chord such as `Ctrl+.`/`⌘.` if a single key feels too easy to hit.
3. **Server or browser?** Proposed: pins saved on the account, so they follow the DM from laptop to tablet. The alternative is browser-only (`localStorage`), cheaper and with no table, but lost on another device.
4. **Order.** Proposed: grouped by domain, then in pin order, with no drag-to-reorder. Is that enough, or should the DM be able to sort the list?
5. **Cap.** Proposed: 30 pins per system. Higher, lower, or none?
6. **Players.** Proposed: players get the panel too, over what they can already read. Or keep it DM-only?

## 10. Task breakdown

_Fill in after the plan is agreed._

## 11. Outcome

_Fill in at close._
