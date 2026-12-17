# SPEC-039: Session notes and the campaign's notes

- **Status:** Draft 2026-12-17 — every question in §9 needs the DM's answer before this is agreed.
- **Date:** 2026-12-17
- **Phase:** 4 (`docs/ROADMAP.md`, "Session notes") and 5 (the campaign "Note" tab that [SPEC-037](./037-navigation-and-page-structure.md) and [SPEC-038](./038-remaining-design-critique-fixes.md) §10.1 left out)
- **Related:** [SPEC-013](./013-campaign-management.md) (campaigns, adventures, scenes), [SPEC-019](./019-formatted-text.md) / [ADR-0016](../adr/0016-formatted-text-as-sanitised-html.md) (formatted text and record links), [SPEC-014](./014-calendar-and-timeline.md) / [ADR-0015](../adr/0015-time-as-a-universal-day-number.md) (the in-world day), [SPEC-022](./022-accounts-roles-and-party-visibility.md) (the campaign section is the DM's), [SPEC-033](./033-export.md) (the setting archive, which leaves campaign material out), [`campaign-design-method.md`](../domain/campaign-design-method.md) §5 (the session diary)

---

## 1. Problem

A DM finishes a session and has nowhere in the app to write down what happened. The campaign has a synopsis (what the campaign is about) and the adventures and scenes have descriptions (what is planned), but nothing records what was actually played: which NPCs the party met, what they promised, which clue they missed, which day of the world it was. That record lives today in a notebook or a separate file, so preparing the next session means reading two places, and asking "when did the party last meet Mira?" means leafing through pages.

The DM also has no place for the campaign's loose working notes — open threads, ideas, reminders that belong to no adventure. The redesign mockup drew a "Note" tab on the campaign page for exactly this; it was left out of SPEC-037 and SPEC-038 because a campaign has no field to hold it.

[`campaign-design-method.md`](../domain/campaign-design-method.md) §5 already names the first of these as a future feature, the **session diary**: a record of what actually happened, written after play, distinct from the planned events of the calendar.

## 2. Goal

The DM can keep a dated diary of the sessions played in a campaign and one free notes field per campaign, and from any record those diary entries mention, see the sessions where it came up.

## 3. Non-goals

- **Not a tool used during play.** Notes are written before or after a session, like the rest of the app ([CLAUDE.md](../../CLAUDE.md), 2026-09-22: the app builds settings, it does not run sessions). No timer, no live log, no "session in progress" state, no quick-capture shortcut.
- **Not in search.** Campaign material stays out of `searchAllDomains` ([AGENT_WORKFLOW.md](../AGENT_WORKFLOW.md), _Scope and product decisions_). A note is found from its campaign or from a record it mentions, not from the search box.
- **Not shown to players** in this spec (see §9.3 for the question). The campaign section is the DM's (SPEC-022).
- **No new link syntax.** A note mentions a record the way every formatted text does already: a record link from the editor's picker (ADR-0016). No `@mentions`, no tags, no free-text matching of names.
- **No attachments or images** on a note. A record that needs an image has its own.
- **No change to the planned calendar.** A session note may say which world day it covers; it does not create, move or complete a calendar event.
- **No per-adventure or per-scene notes field.** Adventures and scenes already have descriptions for what is planned.

## 4. User stories

- As a DM, I want to write what happened at the table after each session, dated, so that I can prepare the next one from a record rather than from memory.
- As a DM, I want to link the NPCs, places and items a session touched, so that I can open them from the note.
- As a DM, opening an NPC, I want to see the sessions where they came up, so that I can recall what the party already knows about them.
- As a DM, I want one free notes space per campaign for open threads and ideas, so that they stop living in a separate file.

## 5. Behaviour

### 5.1 The campaign's notes

1. The campaign page gets a **"Note"** tab beside Avventure, Calendario and Giocatori (SPEC-037's `TabNav`, `?tab=notes`).
2. The tab shows the campaign's **notes**, one formatted-text field (SPEC-019: bold, italic, lists, two heading levels, record links), read-only with a "Modifica" button, like the synopsis.
3. Editing opens the rich-text editor in place or in the campaign form — §9.4.
4. Empty: the tab says the campaign has no notes yet, with the "Modifica" button as its action (SPEC-037's empty state).

### 5.2 Session notes

1. The same "Note" tab lists the campaign's **session notes** below the campaign's notes, newest first — or they get a tab of their own, "Sessioni" (§9.1).
2. A session note has:
   - **date played** (a real-world date, required; defaults to today);
   - **title** (required; defaults to "Sessione N", N = how many notes the campaign has, plus one);
   - **in-world day** (optional; a world date entered with the campaign's date system, as calendar events are; defaults to the campaign's current day, SPEC-036, when one is set);
   - **adventure** (optional; one of the campaign's adventures);
   - **body** (formatted text, with record links).
3. The list shows each note's date played, title, in-world date (if any), adventure (if any) and the first line of its body. Opening one shows the whole note; its record links open the records.
4. "Nuova sessione" opens the note form; saving returns to the list. Edit and delete as for a scene (delete asks first).
5. A campaign's list is paged when it passes one page (`ListPage`'s page size).

### 5.3 "Citato nelle sessioni" on a record

1. Every record page a session note can link to (the `RECORD_LINK_DOMAINS`) shows the DM a **"Citato nelle sessioni"** block: the session notes whose body links to that record, newest first, each with its campaign, date played and title, linking to the note.
2. Only notes in the current game system's campaigns are listed (a campaign belongs to one system, ADR-0013).
3. A player never sees the block, nor any trace that it exists.
4. No mentions: the block is not shown at all (not an empty state), so a record page with no diary history is unchanged.

**Edge cases**

| Situation                                               | Expected behaviour                                                                                                          |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| A campaign with no session notes                        | The list's empty state: "Nessuna sessione annotata", with "Nuova sessione"                                                  |
| A linked record is deleted                              | The note keeps its text; the link degrades as every record link does (ADR-0016); the note no longer lists it                |
| A note's adventure is deleted                           | The note stays, with no adventure                                                                                           |
| The campaign is archived (SPEC-032)                     | Its notes stay readable and editable, like the rest of an archived campaign                                                 |
| A campaign is deleted                                   | Not possible today: a campaign is archived, never deleted (SPEC-032); the notes' cascade only matters if that ever changes  |
| Two notes on the same date                              | Allowed; ordered by date played, then by creation                                                                           |
| A note's body links the same record twice               | The record lists the note once                                                                                              |
| Validation failure (no title, no date, a bad world day) | Field-level errors, as every form                                                                                           |
| Export / import (SPEC-033)                              | Neither is in the setting archive: the DM put campaign material outside it (SPEC-033 §9.3), and notes are campaign material |

## 6. Data model changes

Proposed, pending §9.2 (how mentions are stored), which needs an ADR of its own (the next free number when T1 is written; other drafts are being written in parallel):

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

  mentions  sessionNoteMention[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([campaignId, playedOn])
  @@index([adventureId])
}

// Derived from `body` on every save: one row per distinct record link.
// Recommended in §9.2; never edited directly.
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

- [ ] The campaign page has a "Note" tab showing the campaign's formatted notes, editable by the DM
- [ ] A DM can create, edit and delete a session note with a date played, title, optional world day, optional adventure and a formatted body
- [ ] A campaign's session notes are listed newest first, by date played, then by creation
- [ ] A new note's title defaults to "Sessione N" and its world day to the campaign's current day, when set
- [ ] A record page lists, for the DM, the session notes of the current system that link to it, each once; with none, the block is absent
- [ ] Editing a note's body to remove a link removes the note from that record's list
- [ ] A deleted linked record leaves the note intact and degrades the link
- [ ] A player sees no session note, no campaign notes and no "Citato nelle sessioni" block, on any page
- [ ] Session notes are not returned by `searchAllDomains`
- [ ] Neither session notes nor campaign notes are written to the setting archive (SPEC-033)
- [ ] Every new mutation rejects an unauthenticated request and a player (`requireDm()`)
- [ ] Every new mutation rejects invalid input with field-level errors
- [ ] New UI components have stories; coverage has not dropped

## 9. Open questions

1. **One tab or two?** Recommended: one "Note" tab holding the campaign's notes at the top and the session list below, because the mockup drew one tab and the campaign page already has three. Alternative: a "Sessioni" tab of its own, which reads better once a campaign has dozens of sessions.
2. **How are mentions stored? (an ADR)** Recommended: the derived `sessionNoteMention` table above, rewritten from the sanitised body inside the note's save transaction. It makes "Citato nelle sessioni" one indexed query and keeps working whatever order the sanitiser writes attributes in. The cost: a second place that must agree with the body, kept honest by writing it only in the save action. Alternatives: scanning `body` with `LIKE` at read time (no table, but it depends on the stored HTML's exact attribute order and scans every note), or real foreign keys per domain (one join table per linkable domain — 17 of them today).
3. **Do players ever see a session note?** Recommended: not in this spec. A player-facing "recap" (the DM chooses which notes the campaign's players read, as SPEC-022's `revealedTo` does for records) is a natural follow-up, but it changes who reads the text and so how the DM writes it.
4. **Where are the campaign's notes edited?** Recommended: in place on the "Note" tab (an edit button that swaps the read view for the editor and Save/Cancel), since it is a long text the DM returns to often. Alternative: as one more field in the campaign form, which needs no new component but buries the notes in a dialog.
5. **Does "Citato nelle sessioni" also cover the campaign's own notes?** Recommended: no, only session notes — the campaign's notes are a scratchpad and their links would crowd the list. If yes, the mention table gains a nullable owner.

## 10. Implementation plan

_Fill in after §9 is answered. The likely slices, for scale:_

- **T1** — An ADR (how session-note mentions are stored), from §9.2's answer.
- **T2** — The campaign's notes: column, `PageMeta`, the "Note" tab and its editor.
- **T3** — Session notes: tables, actions with `requireDm()`, the list and form on the campaign page.
- **T4** — "Citato nelle sessioni" on every linkable record page, hidden from players.

## 11. Outcome

_Fill in at close._
