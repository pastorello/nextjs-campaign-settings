# SPEC-039: Session notes and the campaign's notes

- **Status:** Shipped 2026-12-17 — drafted and agreed the same day (the DM answered every question in §9 and asked for the ADR, [ADR-0026](../adr/0026-session-note-mentions-as-a-derived-table.md)); T2, T3, T3b and T4 shipped the same day.
- **Date:** 2026-12-17
- **Phase:** 4 (`docs/ROADMAP.md`, "Session notes") and 5 (the campaign "Note" tab that [SPEC-037](./037-navigation-and-page-structure.md) and [SPEC-038](./038-remaining-design-critique-fixes.md) §10.1 left out)
- **Related:** [SPEC-013](./013-campaign-management.md) (campaigns, adventures, scenes), [SPEC-019](./019-formatted-text.md) / [ADR-0016](../adr/0016-formatted-text-as-sanitised-html.md) (formatted text and record links), [SPEC-014](./014-calendar-and-timeline.md) / [ADR-0015](../adr/0015-time-as-a-universal-day-number.md) (the in-world day), [SPEC-022](./022-accounts-roles-and-party-visibility.md) (what a player sees), [ADR-0026](../adr/0026-session-note-mentions-as-a-derived-table.md) (how mentions are stored), [SPEC-033](./033-export.md) (the setting archive, which leaves campaign material out), [`campaign-design-method.md`](../domain/campaign-design-method.md) §5 (the session diary)

---

## 1. Problem

A DM finishes a session and has nowhere in the app to write down what happened. The campaign has a synopsis (what the campaign is about) and the adventures and scenes have descriptions (what is planned), but nothing records what was actually played: which NPCs the party met, what they promised, which clue they missed, which day of the world it was. That record lives today in a notebook or a separate file, so preparing the next session means reading two places, and asking "when did the party last meet Mira?" means leafing through pages.

The DM also has no place for the campaign's loose working notes — open threads, ideas, reminders that belong to no adventure. The redesign mockup drew a "Note" tab on the campaign page for exactly this; it was left out of SPEC-037 and SPEC-038 because a campaign has no field to hold it.

[`campaign-design-method.md`](../domain/campaign-design-method.md) §5 already names the first of these as a future feature, the **session diary**: a record of what actually happened, written after play, distinct from the planned events of the calendar.

## 2. Goal

The DM can keep a dated diary of the sessions played in a campaign, which the campaign's players can read, and one free notes field per campaign, which only the DM sees; and from any record a diary entry mentions, see the sessions where it came up.

## 3. Non-goals

- **Not a tool used during play.** Notes are written before or after a session, like the rest of the app ([CLAUDE.md](../../CLAUDE.md), 2026-09-22: the app builds settings, it does not run sessions). No timer, no live log, no "session in progress" state, no quick-capture shortcut.
- **Not in search.** Campaign material stays out of `searchAllDomains` ([AGENT_WORKFLOW.md](../AGENT_WORKFLOW.md), _Scope and product decisions_). A note is found from its campaign or from a record it mentions, not from the search box.
- **The campaign's notes are never shown to players.** They are the DM's scratchpad. The diary is shared with the campaign's players (§5.4), read-only: players do not write entries, comment or react.
- **No new link syntax.** A note mentions a record the way every formatted text does already: a record link from the editor's picker (ADR-0016). No `@mentions`, no tags, no free-text matching of names.
- **No attachments or images** on a note. A record that needs an image has its own.
- **No change to the planned calendar.** A session note may say which world day it covers; it does not create, move or complete a calendar event.
- **No per-adventure or per-scene notes field.** Adventures and scenes already have descriptions for what is planned.

## 4. User stories

- As a DM, I want to write what happened at the table after each session, dated, so that I can prepare the next one from a record rather than from memory.
- As a DM, I want to link the NPCs, places and items a session touched, so that I can open them from the note.
- As a DM, opening an NPC, I want to see the sessions where they came up, so that I can recall what the party already knows about them.
- As a DM, I want one free notes space per campaign for open threads and ideas, so that they stop living in a separate file.
- As a player, I want to read the campaign's diary, so that I know where we left off and what we already learned.

## 5. Behaviour

### 5.1 The campaign's notes

1. The campaign page gets a **"Note"** tab beside Avventure, Calendario and Giocatori (SPEC-037's `TabNav`, `?tab=notes`).
2. The tab shows the campaign's **notes**, one formatted-text field (SPEC-019: bold, italic, lists, two heading levels, record links), read-only with a "Modifica" button, like the synopsis.
3. "Modifica" swaps the read view for the rich-text editor in place, with Salva/Annulla (§9.4); it is not a field of the campaign form.
4. Empty: the tab says the campaign has no notes yet, with the "Modifica" button as its action (SPEC-037's empty state).

### 5.2 Session notes

1. The same "Note" tab lists the campaign's **session notes** (the diary) below the campaign's notes, newest first (§9.1).
2. A session note has:
   - **date played** (a real-world date, required; defaults to today);
   - **title** (required; defaults to "Sessione N", N = how many notes the campaign has, plus one);
   - **in-world day** (optional; a world date entered with the campaign's date system, as calendar events are; defaults to the campaign's current day, SPEC-036, when one is set);
   - **adventure** (optional; one of the campaign's adventures);
   - **body** (formatted text, with record links);
   - **visible to players** ("Visibile ai giocatori", a switch, on by default, §9.6).
3. The list shows each note's date played, title, in-world date (if any), adventure (if any) and the first line of its body. Opening one shows the whole note; its record links open the records.
4. "Nuova sessione" opens the note form; saving returns to the list. Edit and delete as for a scene (delete asks first).
5. A campaign's list is paged when it passes one page (`ListPage`'s page size).

### 5.3 "Citato nelle sessioni" on a record

1. Every record page a session note can link to (the `RECORD_LINK_DOMAINS`) shows a **"Citato nelle sessioni"** block: the session notes whose body links to that record, newest first, each with its campaign, date played and title, linking to the note.
2. Only notes in the current game system's campaigns are listed (a campaign belongs to one system, ADR-0013).
3. A player sees the block only on a record page they can already read (SPEC-022), listing only the entries of the campaign they are viewing that they can read (§5.4).
4. No mentions: the block is not shown at all (not an empty state), so a record page with no diary history is unchanged.
5. The campaign's own notes are not mentions: linking a record there does not list it (§9.5).
6. How the app knows which entries link to which record — the "mentions" — is [ADR-0026](../adr/0026-session-note-mentions-as-a-derived-table.md): a table derived from each entry's body, rewritten every time the entry is saved.

### 5.4 What a player sees

1. A player reads the diary of the campaign they are viewing (SPEC-022's campaign selector) on a **"Diario"** page in their navigation: the same list as the DM's, newest first, read-only, with no "Nuova sessione", edit or delete.
2. Opening an entry shows its body. Its record links follow the rule every formatted text already follows for a player (`fetchRecordLinkTargets`): a link to a record the player cannot read renders as its plain text, so a link never reveals that a hidden record exists, only the words the DM wrote.
3. A player never sees the campaign's notes, nor the "Note" tab, nor any entry of a campaign they are not in.
4. A player sees only the entries whose "Visibile ai giocatori" switch is on (§9.6). An entry switched off is absent for them: not in the list, not in "Citato nelle sessioni", and a direct URL to it is refused server-side like any page they cannot read. The DM's list marks such entries.

**Edge cases**

| Situation                                               | Expected behaviour                                                                                                                                                                       |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A campaign with no session notes                        | The list's empty state: "Nessuna sessione annotata", with "Nuova sessione"                                                                                                               |
| A linked record is deleted                              | The note keeps its text; the link degrades as every record link does (ADR-0016); the note no longer lists it                                                                             |
| A note's adventure is deleted                           | The note stays, with no adventure                                                                                                                                                        |
| The campaign is archived (SPEC-032)                     | Its notes stay readable and editable, like the rest of an archived campaign                                                                                                              |
| A campaign is deleted                                   | Not possible today: a campaign is archived, never deleted (SPEC-032); the notes' cascade only matters if that ever changes                                                               |
| Two notes on the same date                              | Allowed; ordered by date played, then by creation                                                                                                                                        |
| A note's body links the same record twice               | The record lists the note once                                                                                                                                                           |
| A player in no campaign                                 | No diary: the "Diario" page says they are in no campaign, with no list (T3b; the navigation entry stays, as the header knows only that the reader is a player)                           |
| An entry names a secret in plain words                  | The player reads it: the body is shown as written. Only record links are filtered (§5.4.2), so a secret belongs in the campaign's notes, or in an entry with "Visibile ai giocatori" off |
| Validation failure (no title, no date, a bad world day) | Field-level errors, as every form                                                                                                                                                        |
| Export / import (SPEC-033)                              | Neither is in the setting archive: the DM put campaign material outside it (SPEC-033 §9.3), and notes are campaign material                                                              |

## 6. Data model changes

Mentions as [ADR-0026](../adr/0026-session-note-mentions-as-a-derived-table.md) decides. `visibleToPlayers` is §9.6's switch:

```prisma
model campaign {
  // …
  notes        String? // SPEC-039: formatted text (ADR-0016), DM-only
  sessionNotes sessionNote[]
}

model sessionNote {
  id          Int        @id @default(autoincrement())
  campaignId  Int
  campaign    campaign   @relation(fields: [campaignId], references: [id], onDelete: Cascade)
  adventureId Int?
  adventure   adventure? @relation(fields: [adventureId], references: [id], onDelete: SetNull)

  playedOn  DateTime @db.Date // real-world date
  worldDay  Int?               // universal day number (ADR-0015); null = not given
  title     String
  body      String?            // formatted text (ADR-0016)
  visibleToPlayers Boolean @default(true) // §9.6 — on by default

  mentions  sessionNoteMention[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([campaignId, playedOn])
  @@index([adventureId])
}

// ADR-0026: derived from `body` on every save, one row per distinct record
// link; never edited directly.
model sessionNoteMention {
  noteId   Int
  note     sessionNote @relation(fields: [noteId], references: [id], onDelete: Cascade)
  domain   String // a RECORD_LINK_DOMAINS value — stored data, like the link's own attribute
  recordId Int

  @@id([noteId, domain, recordId])
  @@index([domain, recordId])
}
```

- **Backfill:** none. `campaign.notes` is nullable; the two tables start empty.
- **Reversible:** yes — an additive migration; dropping the column and the two tables undoes it.
- **Column names:** English, like every column added since SPEC-013.

## 7. Metadata changes

- `campaignMeta.ts`: a `notes` field, `FieldType.string`, `ControlType.RichText`, `nullableToOptional(richTextValidator().optional())` — the synopsis's declaration.
- A new `app/lib/config/campaigns/sessionNoteMeta.ts` declaring `title`, `playedOn`, `worldDay`, `adventureId` and `body`. Session notes have no list page and no header filters of their own — they exist only within their campaign — so, like scenes, they are an inline collection edited by a bespoke component under `app/ui/campaigns/` ([ADR-0011](../adr/0011-inline-collections-outside-the-metadata-layer.md)); each field still declares its `PageMeta`, and the component reads those validators and labels.
- `sessionNoteMention` has no metadata: it is written only by the save action, from the sanitised body.

## 8. Acceptance criteria

- [x] The campaign page has a "Note" tab showing the campaign's formatted notes, editable by the DM
- [x] A DM can create, edit and delete a session note with a date played, title, optional world day, optional adventure and a formatted body
- [x] A campaign's session notes are listed newest first, by date played, then by creation
- [x] A new note's title defaults to "Sessione N" and its world day to the campaign's current day, when set
- [x] A record page lists, for the DM, the session notes of the current system that link to it, each once; with none, the block is absent
- [x] A player reads the diary of the campaign they are viewing, read-only, and no other campaign's
- [x] An entry with "Visibile ai giocatori" off is absent for a player: list, record pages and its own URL
- [x] A new entry has "Visibile ai giocatori" on
- [x] In an entry a player reads, a link to a record they cannot read renders as plain text
- [x] A player's "Citato nelle sessioni" lists only entries of their campaign that they can read
- [x] Editing a note's body to remove a link removes the note from that record's list
- [x] A deleted linked record leaves the note intact and degrades the link
- [x] A player never sees the campaign's notes, on any page
- [x] Every new diary mutation refuses a player (`requireDm()`), and every diary read for a player is scoped to their campaign server-side
- [x] Session notes are not returned by `searchAllDomains`
- [x] Neither session notes nor campaign notes are written to the setting archive (SPEC-033)
- [x] Every new mutation rejects an unauthenticated request and a player (`requireDm()`)
- [x] Every new mutation rejects invalid input with field-level errors
- [x] New UI components have stories; coverage has not dropped

## 9. Questions

_All answered by the DM on 2026-12-17._

1. ~~**One tab or two?**~~ **Answered 2026-12-17: one "Note" tab**, the campaign's notes above the diary.
2. ~~**How are mentions stored?**~~ **Answered 2026-12-17: write the ADR.** [ADR-0026](../adr/0026-session-note-mentions-as-a-derived-table.md): a derived `sessionNoteMention` table, rewritten from the sanitised body inside the entry's save transaction.
3. ~~**Do players ever see a session note?**~~ **Answered 2026-12-17: the diary yes, the notes no.** The campaign's notes are the DM's; the diary is shared with the campaign's players "so they can see where we are" (§5.4).
4. ~~**Where are the campaign's notes edited?**~~ **Answered 2026-12-17: in place on the tab.**
5. ~~**Do the campaign's own notes count as mentions?**~~ **Answered 2026-12-17: no.**
6. ~~**Every diary entry, or a switch per entry?**~~ **Answered 2026-12-17: a switch per entry, on by default.** The diary is shared as asked in §9.3, and the DM can keep one entry back (a session whose recap would spoil a twist) without moving it elsewhere.

## 10. Implementation plan

_The slices; each task's files are planned when it starts, one PR per task:_

- **T1** — ~~ADR~~ written with this draft: [ADR-0026](../adr/0026-session-note-mentions-as-a-derived-table.md).
- **T2** — The campaign's notes: column, `PageMeta`, the "Note" tab and its editor. **Shipped 2026-12-17:** `campaign.notes` (additive migration), `campaignMeta.notes`, `updateCampaignNotes` (`requireDm()`, the meta's validator; `updateCampaign` no longer writes the field), `CampaignNotes` on `?tab=notes` with SPEC-037's empty state, `e2e/campaign-notes.spec.ts`. Not in search or the archive: neither reads `campaign`.
- **T3** — Session notes: tables, actions with `requireDm()`, the list and form on the campaign page, the mentions rewrite. **Shipped 2026-12-17:** `sessionNote` + `sessionNoteMention` (additive migration), `sessionNoteMeta`, `createSessionNote` / `updateSessionNote` / `deleteSessionNoteById` (`requireDm()`; the adventure must be the campaign's; the mention rows are rebuilt from the sanitised body by `sessionNoteMentions` in the same Prisma write as the body, ADR-0026), `fetchSessionNotes` (newest first, paged at `DEFAULT_ITEMS_PER_PAGE` through `?page=`), `SessionNoteList` + `SessionNoteForm` under `CampaignNotes` on `?tab=notes`, `e2e/session-notes.spec.ts`. The in-world day uses `WorldDateInput` with its new `withHour={false}`; the date played is an `<input type="date">` (`TextInput`'s `inputType="date"`), stored in a `date` column and handled as `YYYY-MM-DD`. Not in search or the archive: neither reads `sessionNote`. Nothing reads the mentions yet (T4).
- **T3b** — The player's "Diario" page, scoped server-side to the campaign they view. **Shipped 2026-12-17:** `/[system]/diary` (in `PLAYER_PAGES`; a player-only `NavItem` under Campagna, `playerOnly`), `fetchPlayerDiary` (the viewer's campaign from `getViewer`, `visibleToPlayers: true` in the query; `null` for anyone else), `PlayerDiary` (read-only, each entry anchored `#session-note-<id>`), the bodies resolved by `ResolvedRecordLinks` under the player's scope. `?note=<id>` opens the page holding that entry, in full — the link T4's block uses for a player; an entry the player cannot read is ignored like a missing one. A DM there goes to the campaign list; an entry has no page of its own, so the "own URL" of §5.4.4 is `?note=`, which never reveals a hidden entry. The adventure is not shown to players (adventures are the DM's prep). `fetchSessionNotes` and `fetchPlayerDiary` share `readSessionNotePage`. `e2e/player-diary.spec.ts`.
- **T4** — "Citato nelle sessioni" on every linkable record page, the DM's and the player's. **Shipped 2026-12-17:** `fetchSessionMentions` (one query on `sessionNoteMention`'s `(domain, recordId)` index for every record a page shows: the route's system's campaigns, newest first; a player's limited to their campaign's entries with "Visibile ai giocatori" on, none without a campaign), mounted by the server component `ResolvedSessionMentions` and handed down by `SessionMentionsProvider`, like the record-link targets; `SessionMentions` draws the block, nothing when there is no entry. Where it sits: under the card of every compendium row (`LibraryRow`'s `record` prop; the Daggerheart card-grid view stays without it, being the printed card face), on a domain's page, on a class's page and under each of its subclasses, and in a place's map popover, which loads it through the Server Action `fetchPlaceSessionMentions` (a hidden place answers like one with no entry). An entry links to `sessionNoteHref`: the DM's to the campaign's "Note" tab, a player's to T3b's "Diario", both as `?note=<id>#session-note-<id>`; the DM's tab now reads `?note=` (`fetchSessionNotes`' `noteId`) to show the page holding the entry, open. `e2e/session-mentions.spec.ts`.

## 11. Outcome

Shipped on 2026-12-17, the day it was agreed, in four PRs, one per task (T1 was the ADR, written with the draft in #498):

- **T2 (#504) — the campaign's notes.** `campaign.notes`, edited in place on the campaign page's new "Note" tab (`?tab=notes`) by `updateCampaignNotes` (`requireDm()`). Like the whole campaign page, the tab is DM-only.
- **T3 (#505) — the session diary.** `sessionNote` and `sessionNoteMention` (one additive migration), the DM's list and form under the campaign's notes, paged through `?page=`. Each save rebuilds the note's mention rows from the sanitised body, in the same write (ADR-0026).
- **T3b (#506) — the player's "Diario".** `/[system]/diary`, read-only, scoped server-side to the campaign the player is viewing and to the entries with "Visibile ai giocatori" on. `?note=<id>` opens the page that holds an entry; an entry the player cannot read is ignored like a missing one.
- **T4 (#508) — "Citato nelle sessioni".** One read per page of the mentions of every record it shows. The block sits under compendium rows, on domain and class pages (subclasses included) and in a place's map popover. Its links reuse T3b's `?note=` on both sides: the DM's Note tab reads it too.

Deviations and things left out:

- An entry has no page of its own. §5.4.4's "own URL" is the diary page's `?note=`, which never tells a hidden entry from a missing one.
- The Daggerheart card-grid view (`?view=cards`) has no mentions block, because it draws the printed card face. The default row view has it.
- The player's diary does not show an entry's adventure, because adventures are the DM's prep.
- Neither kind of note is in search (`searchAllDomains` reads no campaign table) or in the setting archive (`buildSettingArchive` holds no campaign material).
