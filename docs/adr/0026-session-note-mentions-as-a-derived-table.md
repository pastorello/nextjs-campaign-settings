# ADR-0026: Store a session note's mentions as a derived table, rewritten on save

- **Status:** Accepted
- **Date:** 2026-12-17
- **Deciders:** the DM (asked for this ADR, 2026-12-17, answering SPEC-039 §9.2)
- **Related:** [SPEC-039](../specs/039-session-and-campaign-notes.md), [ADR-0016](./0016-formatted-text-as-sanitised-html.md) (formatted text, record links), [ADR-0017](./0017-record-images.md) (real foreign keys over a polymorphic owner), [ADR-0020](./0020-roles-in-the-session-and-four-guards.md) (roles), [SPEC-022](../specs/022-accounts-roles-and-party-visibility.md) (what a player sees)

## Context

SPEC-039 gives each campaign a session diary. A diary entry's body is formatted text, and the DM links the records a session touched with the editor's record-link picker. ADR-0016 stores such a link as an anchor carrying two attributes and nothing else:

```html
<a data-record-domain="npc" data-record-id="42">Mira</a>
```

The spec's "Citato nelle sessioni" block asks the opposite question: given NPC 42, which diary entries link to it? Every record page that can be linked (17 domains in `RECORD_LINK_DOMAINS` today) needs that answer, for the DM and, since the DM made the diary visible to the campaign's players, for a player too, limited to their campaign.

Facts that constrain the choice:

- The link lives inside an HTML string. Nothing in the database knows it is there until something reads that string.
- The sanitiser (`sanitizeRichText`) is the one writer of stored bodies, and a body is only ever written through a Server Action that runs it.
- Diary entries and links are campaign material: they stay out of search and out of the setting archive (SPEC-033), so nothing but the save action writes a body.
- One DM, a few campaigns, perhaps a few hundred entries over years. Scale is not the problem; a wrong answer on a record page is.
- `RECORD_LINK_DOMAINS` values are already stored data (ADR-0016): renaming one breaks existing links.

## Decision

We will keep a **`sessionNoteMention`** table, `(noteId, domain, recordId)`, primary key on all three, indexed on `(domain, recordId)`, `noteId` cascading on the note's delete. It is **derived**: the session note's save action reads the sanitised body with `collectRecordLinks`, takes each distinct `(domain, id)` record link, and replaces the note's mention rows with that set **in the same transaction** that writes the body. Nothing else writes the table, and nothing edits a mention directly.

"Citato nelle sessioni" is one query on `(domain, recordId)`, joined to the note and its campaign, filtered by the current system and, for a player, by the campaign they are viewing.

## Alternatives considered

### Scan the bodies at read time (`LIKE` / regex on `body`)

No table and nothing to keep in step: a record page searches every note body for the anchor. It is the simplest thing that could work, and at one DM's scale the scan itself would be fast enough. It was not chosen because the match depends on the exact bytes the sanitiser writes — attribute order, quoting, whitespace — which ADR-0016 never promised to keep stable; a sanitiser upgrade that reorders two attributes would make every "Citato nelle sessioni" block silently empty, with no error anywhere. The CLAUDE.md entry on SPEC-019 T6 already refuses to let a search touch markup for the same reason. A parse at read time (load every note, parse each body) avoids the byte dependency but reads every note of the system on every record page.

### One join table per linkable domain, with real foreign keys

`sessionNoteNpc`, `sessionNotePlace`, … each with a foreign key to its record, as ADR-0017 prefers over a polymorphic owner. The database would then clean up a mention when its record is deleted. Rejected as out of proportion: 17 tables today, one more with every catalogue added, each needing its own write and read path, to hold rows that are only ever a copy of what the body already says. ADR-0017's reason for real keys — an image row with no owner leaks files on disk — does not apply: a mention to a deleted record costs nothing and is filtered out by the read.

### Store mentions as a column on the note (an array of `"domain:id"` strings)

One column, written with the body, queryable with a GIN index and `@>`. Close to the chosen option, and it would avoid a table. Not chosen because Prisma has no typed query for array containment on a composite value, so the read becomes raw SQL; and a row per mention reads, indexes and tests more plainly.

## Consequences

**Positive**

- "Citato nelle sessioni" is a single indexed query, independent of how the sanitiser serialises HTML.
- The body stays the source of truth: the table is rebuildable from the bodies at any time, so a bug in it is fixed by re-deriving, not by repairing data.
- A player's version of the query adds one join (the note's campaign = the campaign they are viewing) and nothing else.

**Negative**

- Two places say the same thing. If any future path writes a body without going through the save action (a script, an import, a migration), the mentions go stale. The rule is stated in the action's code and in this ADR; a test pins that saving rewrites them.
- No foreign key from `recordId` to its record: a deleted record leaves mention rows behind until the note is next saved. The read joins through the record-link resolution (ADR-0016), which already treats a missing record as no link, so nothing is shown for them.

**Neutral / follow-up work**

- The parse already exists: `collectRecordLinks` (`app/lib/utils/richText/`), which `fetchRecordLinkTargets` uses to batch a page's links. The save action reuses it on the sanitised body rather than writing a second parser.
- The campaign's own notes (one field on `campaign`) are not mentions: the DM decided they do not count (SPEC-039 §9.6), so the table has one owner.

## Revisit when

- Another formatted-text field (a scene's description, an NPC's) needs a "where is this mentioned" list: then the table should gain a general owner, or become one mentions table for every formatted field, rather than a second copy of this pattern.
- Bodies start being written by anything other than the save action — import, a bulk edit, a migration — because each of those must then rebuild the mentions or the table must go.
