# SPEC-033: Export and import the setting — a zip of Markdown, structured data and images

- **Status:** Shipped 2026-12-16 — T1 shipped 2026-11-04 (the DM said go the same day), T2–T6 2026-12-16. Agreed 2026-10-15 — written 2026-10-15 from the ROADMAP's Phase 5 entries "Export" and "Import". The DM answered the first round of product questions the same day (§9, _Answered_); every question is answered (§9) and the spec is agreed as written.
- **Date:** 2026-10-15
- **Phase:** 5
- **Related:** [ADR-0003](../adr/0003-metadata-driven-domain-configuration.md) (the metadata layer both directions are driven by) · [ADR-0008](../adr/0008-map-image-storage.md) and [ADR-0017](../adr/0017-record-images.md) (where images live and how they are validated) · [ADR-0016](../adr/0016-formatted-text-as-sanitised-html.md) (descriptions, and the record links inside them) · [SPEC-022](./022-accounts-roles-and-party-visibility.md) (`dmOnly`, reveals) · [SPEC-018](./018-game-systems.md) §5 and [`licensing.md`](../domain/licensing.md) (what carrying content out of the app requires) · `app/seed/importLibrary.ts` (the existing `pnpm db:import`, which this supersedes for new exports)

---

## 1. Problem

**The setting can neither leave the app nor come back into it.** A DM who wants a printed handout, a readable copy that does not depend on Postgres, a backup of the world with its maps, or to move the setting to another install has no way to do it. Everything — places and their map images, NPCs, deities, factions, the catalogues — lives in one database and one upload directory. The only import is a developer script that reads an old spell-library file and matches on name.

## 2. Goal

A DM downloads the whole setting as one zip — readable Markdown, structured data and every map and record image — and can import that zip into an app instance to recreate the setting.

## 3. Non-goals

- **Campaign material** (campaigns, adventures, scenes, creatures, loot, campaign events and "today"). It is the DM's private working material (stays out of search), and **the DM put it outside the export, 2026-10-15**.
- **Accounts, roles, members and reveals.** People and who sees what belong to an install, not to the setting. An import creates no user and reveals nothing to anyone.
- **Formats other than this app's own.** Importing from D&D Beyond, 5e.tools or CSV is a different problem with a different parser; the ROADMAP keeps it as its own entry.
- **Overwriting.** An import only adds (§5); it never updates or deletes a record that is already there.
- **PDF.** The DM chose Markdown only; printing is the browser's job.
- **Publication.** A file leaving the app is not publishing, but the attribution it needs to travel with it (§5, step 6).

## 4. User stories

- As a DM, I want to download the whole setting as one file so that I keep a readable copy with its maps that does not depend on the database.
- As a DM, I want to download a single record or one domain's list as Markdown so that I can print it for the table.
- As a DM, I want to import such a file into a fresh install so that I recreate the setting there, with its places in the same tree and its maps in place.
- As a DM, I want an import to tell me what it would do before it does it, and to change nothing if anything in it is invalid.

## 5. Behaviour

### Export

1. A record card and a list page have an "Export" action (Markdown for one record; the list's current filter for a list). The dashboard has "Export setting", which returns the zip. All are **DM only**.
2. The zip has this shape:

   ```
   manifest.json            format version, app version, export date, the systems present, counts per domain
   data/<domain>.json       every record of the domain, as structured rows keyed by this export's own ids
   markdown/<domain>/<slug>.md   one readable file per record; plus markdown/index.md
   images/maps/<key>        the map image of each place that has one
   images/records/<key>     each record image (display version)
   NOTICE.md                attribution, when the setting carries SRD-derived content
   ```

3. **One field list.** The Markdown and the JSON are both produced from `pageMetaFields` and `pagesConfig`: the title, then each field in page order, labelled from the catalogues in the DM's locale; option-backed values resolve to their labels. A field added to the metadata appears in both with no change to the export code.
4. A formatted description is converted from its stored sanitised HTML to Markdown (paragraphs, lists, headings, emphasis); a record link becomes the record's name. In the JSON the HTML is kept as stored, with its `data-record-domain` / `data-record-id` links, because the import needs them (§5, Import step 5).
5. Included: places (zones and landmarks, with their tree and footprints), NPCs, deities, factions, the 5e catalogues (spells, magic items, treasures) and every Daggerheart catalogue. Not included: §3.
6. When any record has `origin: srdReference` or comes from a 5e SRD catalogue, `NOTICE.md` carries the statement `NOTICE.md` at the repository root holds (SPEC-018 §5), and the manifest says why.
7. Built server-side by a route handler that checks the DM's session first.

### Import

1. The DM uploads the zip on a dashboard page. The server **reads it without writing anything** and returns a summary: counts per domain, records whose name already exists, and every problem found.
2. The DM confirms; only then is anything written. The write is **one transaction**: any failure leaves the database exactly as it was.
3. Every record passes through the same declared Zod validators the forms use (`buildCreateSchema`); no row reaches Prisma unvalidated. An unknown format version, a missing manifest or a record that fails validation refuses the import and names the entry.
4. Records are **always created**, never matched and never overwritten. The ids in the file are this export's own: new rows get new ids, and every relation (place parent, landmark → place, NPC/deity → place or landmark, NPC → faction, Daggerheart links) is remapped through a table built in dependency order — places by depth, then landmarks, factions, NPCs, deities, catalogues.
5. **Record links inside descriptions are rewritten** to the new ids. A link whose target is not in the file is turned into plain text, not left pointing at someone else's row.
6. Images are stored through the same pipeline as an upload (`processRecordImage`, the map image upload rules): re-encoded, size-checked and given new keys. The zip's own bytes are never served.

**Edge cases**

| Situation                                          | Expected behaviour                                                                              |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Empty domain on export                             | The file says there are no records; the archive keeps the folder                                |
| A record with no value for a field                 | Omitted from the Markdown; `null` in the JSON                                                   |
| `dmOnly` field                                     | Exported (the DM alone exports); imported into the same field                                   |
| Import into a database that already has the world  | Succeeds, creates a second copy; the summary warned of the name collisions first (§9, answer 8) |
| A zip with a path like `../x` or an absolute path  | Refused whole (zip-slip); entries are read by exact expected name, never extracted to disk      |
| A zip that decompresses to far more than it claims | Refused: entry count, per-entry size and total uncompressed size are capped before reading      |
| An image that is not an image, or too large        | The record is imported without its image and the summary lists it (§9, answer 10)               |
| Rich-text link to a record not in the file         | Plain text                                                                                      |
| A file exported by a newer app version             | Refused with the version it needs                                                               |
| Two records of one domain with the same name       | Both are imported; the slug of the second gets its id appended in the Markdown                  |

## 6. Data model changes

None expected. The format version lives in `manifest.json`, not in the database. If a record needs remembering where it came from (for a later merge), that is a new spec, not this one.

## 7. Metadata changes

Probably none. The one candidate is a per-field `exportable?: false` for a field whose value is meaningless outside the install, declared on `PageMeta` like `dmOnly`; add it only when a real field needs it.

## 8. Acceptance criteria

- [x] Exporting then importing into an empty database, then exporting again, produces the same `data/` files up to ids (the round-trip test, in E2E) — _met on a cut-down archive (one faction, one NPC with a portrait and a link); a whole-setting copy would duplicate every seeded name for later specs (T6)_
- [x] The Markdown and the JSON of a record contain every non-empty field of its page in `pagesConfig` order; adding a field to a meta adds it to both (test over `pageMetaFields`)
- [x] A place's tree, its landmarks and every NPC/deity/faction relation survive the round trip; a rich-text record link points at the imported record — _the tree and the existing-world case against Postgres and in `writeSetting.test.ts`, the link in the E2E round trip_
- [x] Every place map image and record image is in the zip and comes back attached to its record after import
- [x] No campaign, adventure, scene, user, member or reveal is in the zip, and an import creates none
- [x] An import that contains one invalid record changes nothing (all-or-nothing)
- [x] The dry run writes nothing, to the database or to the upload directory
- [x] A hostile zip (path traversal, bomb, wrong content types, oversized image) is refused; each has a test
- [x] Both directions reject an unauthenticated request and a `player`
- [x] Coverage has not dropped

## 9. Implementation plan

**Answered (the DM, 2026-10-15)**

1. **Format:** Markdown only, no PDF — and the DM needs an export **and an import** of the setting, which is why the zip also carries structured data (Markdown alone cannot round-trip).
2. **First slice:** record and domain exports first; the whole-setting archive follows (T-order below).
3. **Campaign material:** outside the export.
4. **Licence statement:** carried automatically.
5. **Images:** map images (and record images) are downloaded, so the export is a zip with images and several files.
6. **Who:** the DM only.
7. **Import and export in one spec** (the DM, over splitting them), and "campagna" means the **setting**, not the game campaigns.

8. **Import into a database that already has the world:** it adds a second copy, after a dry-run summary that lists the name collisions. No matching by name, no update (what `importLibrary.ts` does, and destructive).
9. **World history:** out of the first version. The calendar's date systems and world-history events (no campaign; many-to-many links to places, NPCs, deities, factions) are a follow-up once the rest round-trips.
10. **A bad image:** the record is imported without its image and the summary lists it; the import is not refused.

**Files touched, in order** (provisional)

| #   | File                                                              | Change                                                                                   |
| --- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 1   | `app/lib/utils/export/renderRecordMarkdown.ts`, `toRecordJson.ts` | Pure: meta + record + locale → Markdown / structured row                                 |
| 2   | `app/lib/utils/export/htmlToMarkdown.ts`                          | Over the ADR-0016 allow-list only                                                        |
| 3   | `app/api/export/**/route.ts`, `app/ui/export/**`                  | DM-only handlers; buttons on cards and lists                                             |
| 4   | `app/lib/export/buildSettingArchive.ts`, zip writer               | The archive; needs a zip library — **an ADR first** (candidates: `fflate`, `archiver`)   |
| 5   | `app/lib/import/readSettingArchive.ts`                            | Safe reader: caps, exact entry names, manifest/version check, Zod over every row         |
| 6   | `app/lib/import/writeSetting.ts`                                  | One transaction, dependency order, id remap table, rich-text link rewrite, images stored |
| 7   | `app/ui/import/**`, `app/lib/actions/**`-convention Server Action | Upload, dry-run summary, confirm                                                         |

**Risks**

- **A second place that knows the fields.** An exporter or importer with a hand-written field list is the drift the metadata layer exists to prevent; both read the metadata, and the round-trip test is what notices.
- **Remapping is where bugs hide.** A relation missed in the table imports silently pointing at nothing or, worse, at someone else's row. The round-trip test over every relation in `schema.prisma` is the guard; a new relation must fail it until mapped.
- **Untrusted input.** The zip is user-supplied: zip-slip, bombs, and image decoders (§5). Images go through the existing re-encoding pipeline and are never served as uploaded.
- **Transaction size.** A real setting (hundreds of places, a library of spells and items) is thousands of rows. Time it on a realistic one before setting the timeout — SPEC-032's copy transactions were timed the same way (§9 there).
- **Name drift in the format.** JSON keys are the English field names; the old library files (Italian keys) stay with `importLibrary.ts`, which this does not replace until the DM says so.

## 10. Task breakdown

One task, one PR, merged before the next. **Started by the DM on 2026-11-04.**

- [x] **T1** — `renderRecordMarkdown` and `htmlToMarkdown`, pure; a single record's and a list's Markdown export, DM only. _(test: every field in order; a new meta field appears; rich-text conversion over the allow-list; an unauthenticated request and a `player` are refused)_
  - _Done 2026-11-04._ `GET /api/export/[pageType]` (`requireApiDm`) writes the list under its query string's filter, every page of it, or with `?id=` one record; `?locale=` picks the catalogue. Both read through the list's own reader (`fetchListItems`, moved out of `EntityList`), so an export filters exactly like its page. Two `getQuery` changes came with it, each its own commit: `id` as the last sort key (names are not unique, so a page boundary between two equal names could repeat one and skip the other — on the list pages too), and a generic `id` filter, since `id` is in no page's `queryFields`.
  - **Where the actions are:** on the admin list (`EntityList`) — a download per table row and "Export list" above the table — not on the public cards. The admin list is the DM's own surface and one component for every domain; the cards are shared with players and have no DM-only control today. A card-level action is a later change if the DM wants one. The phone-width row leaves the per-record action out, like `AssignLocationButton`; the list-wide one is there.
  - **Not in the Markdown yet:** places (no list page of this shape — they come with the archive, T3), inline collections (a Daggerheart class's or adversary's features, ADR-0011 — not `pagesConfig` fields), and an NPC's or deity's location (derived, not a field). Left out on purpose: `id`, the image (a file in T3's archive) and the `revealedTo*` fields (§3).
- [x] **T2** — Structured rows (`toRecordJson`) and the `manifest.json` format, with its version. _(test: the JSON of a record carries every field and the rich-text links as stored)_
  - _Done 2026-12-16._ `toRecordJson` writes every field of the page but the reveal campaigns (`exportFields`, now shared with `markdownFields`), in page order, with the value as stored: option values, not labels; formatted text as its sanitised HTML, record links included; an empty field as `null`, so every row of a domain has the same keys. `id` and `imageId` are the export's own and are kept for T3/T5 to remap. `toDomainJson` is `data/<domain>.json`: `{ domain, records }`. A value that is not JSON-shaped throws rather than being written as `{}`.
  - **The manifest** (`exportManifest.ts`): `formatVersion` (1), `exportedAt` (ISO), `systems` (the systems whose catalogues have records; shared pages name none) and `counts` (every domain, an empty one as `0`). `readManifest` is what T4 calls first: a newer `formatVersion` is refused with that version whatever the rest looks like, anything off-schema is refused with its issues. **No "app version":** the app has no release version (`package.json` carries none); the format version is what a reader needs and stands in for it.
  - **Left for T3**, where the archive is assembled: places (no `pagesConfig` page), the inline collections of ADR-0011 (Daggerheart class and adversary features) and the NPC/deity location, which are not page fields; T3 adds them to the rows and `places` to the manifest's counts before format 1 ships.
- [x] **T3** — ADR for the zip library; the whole-setting archive with images and `NOTICE.md`. _(test: archive contents and layout; no campaign, user or reveal; images present)_
  - _Done 2026-12-16._ [ADR-0024](../adr/0024-fflate-for-the-setting-archive.md): `fflate` for both directions (the DM chose it over `archiver`, which only writes). `GET /api/export` (`requireApiDm`, `?locale=`) returns `setting-<date>.zip`, built in memory by `buildSettingArchive` from `fetchSettingData` (which also calls `requireDm`: places and locations are read with no reveal filter). The overview's header has "Esporta l'ambientazione" for a DM only.
  - **What the rows hold beyond T2:** an NPC's or deity's `zoneId`/`poiId`, and each ADR-0011 inline collection (`features`, an adversary's `experiences`) under its own key, its columns taken from its meta (`archiveExtras.ts`). `data/places.json` and `data/landmarks.json` list the `zone`/`poi` columns but timestamps and reveals; `archiveExtras.test.ts` compares both lists, and the inline tables, with `schema.prisma`, so a new column or collection fails until listed. `data/images.json` maps each record image id to its file, `images/records/<displayKey>`; a place's map is `images/maps/<mapImage>`. An image key that is not a bare file name is never read, and a file gone from disk is left out and named in the manifest's `missingImages`.
  - **The manifest** gained `places`/`landmarks` counts, `notice` (why `NOTICE.md` is there) and `missingImages`. Still format 1: nothing had shipped it.
  - **`NOTICE.md`:** with any 5e catalogue record (spells, magic items, treasures: the app cannot tell the DM's own text from SRD text) it carries the root `NOTICE.md`'s SRD 5.2.1 statement, kept equal by a test; with Daggerheart records marked `srdReference` it lists them. **The DPCGL 2.0 §4.1 attribution** for Daggerheart SRD references was left to the DM at first (the SRD 5.2.1 statement would name the wrong licensor, and sharing under the DPCGL triggers its release of claims, `licensing.md`); on 2026-12-16 the DM approved the licence's standard wording. `NOTICE.md` now carries the DPCGL's own Daggerheart example statement (checked against the DPCGL 2.0 text that day), the licence and SRD links, then the records marked `srdReference` as the modification statement.
  - **Markdown:** `markdown/<domain>/<slug>.md` as T1 writes them, `markdown/places/<slug>.md` (title, kind, parent, description, landmarks) and `markdown/index.md`. The record pages still leave out locations and inline collections (T1's note); the structured rows carry them.
- [x] **T4** — `readSettingArchive` and the dry-run summary. _(test: each hostile zip of §8; an invalid row names its entry; nothing is written)_
  - _Done 2026-12-16._ `readSettingArchive` (pure) streams the zip through `fflate`'s `Unzip` (`unzipEntries`): each entry's name and declared size are checked before a byte is inflated, and the bytes actually inflated are counted, so a lying header is cut off too. Caps (`archiveLimits.ts`): 200 MB upload, 20,000 entries, 64 KB manifest, 32 MB per data file, the 10 MB image upload rule per image, 512 MB inflated in all. Only exact expected names are inflated (`manifest.json`, `data/<domain>.json`, `images/{records,maps}/<bare name>`); Markdown, `NOTICE.md` and anything else are never read. An unsafe name (`..`, absolute, drive letter, backslash, NUL) or a duplicate name refuses the whole archive.
  - **Validation:** the manifest first (`readManifest`: newer format → `newerFormat` with the version), then every data file's envelope and count against the manifest, then every row. A domain row's page fields go through `buildCreateSchema`, the create form's own validator, so they come out sanitised and coerced; an empty field (`null` in the file) is read as its declared default, as the app reads an empty column. Places, landmarks and `data/images.json` have schemas built from the map's own validators (`zoneMeta`, `footprintSchema`, the place kinds and landmark categories); a map key must be a bare file name. Duplicate ids in a file are refused. Every problem is reported, each naming its entry, record and field (`data/factions.json › #2 (id 5) › name`), as a code the import page will word (`ArchiveProblem`).
  - **Images** that are missing or over the cap do not refuse the import: they are listed in `missingImages` (§9, answer 10).
  - **The dry run** is `previewSettingImport(formData)`, a DM-only Server Action: it reads the archive and returns the counts per domain, the names each domain already has (`fetchExistingNames`, one read per domain) and the missing images, or the problems. It writes nothing; its test mocks Prisma with reads only and the image stores' `put`. The page that calls it is T6.
  - _Changed 2026-12-23 (TD-175):_ the dry run is `POST /api/import?dryRun=1` and the import `POST /api/import`. As Server Actions they failed for any archive over 1 MB.
  - **Left for T5:** relations between rows (a parent, a faction or a domain id that no row of the file has) are checked where the id remap table is built.
- [x] **T5** — `writeSetting`: records in dependency order with id remapping and rich-text link rewriting, one transaction. _(test: tree and relations survive; a failure part-way leaves nothing)_
  - _Done 2026-12-16._ `readSettingArchive` now also runs `checkArchiveRelations`: every relation field (`relationFields`, from each field's `optionTable` through `RELATION_TARGETS`), an NPC's or deity's place and landmark, a place's parent and a landmark's place must name a row of the archive (`missingReference`), the place tree must have no cycle (`placeCycle`), and a record's landmark must be in its place (`locationMismatch`, ADR-0010). `importRelations.test.ts` fails for a page field whose table is neither mapped nor known to be unexported (the reveal campaigns), so a new relation cannot import pointing at the old ids.
  - **`importSetting(formData)`**, a DM-only Server Action, reads and validates the archive again (nothing the dry run returned is trusted) and runs `writeSetting` in one `prisma.$transaction` (120 s timeout, to be timed in T6): any failure rolls the whole import back. Records are always created, never matched (§9, answer 8).
  - **`writeSetting`** creates places by depth (`placesByDepth`), then landmarks, then the domains in `IMPORT_ORDER` (each after the domains its relations point into; `importOrder.test.ts` checks it), keeping an old-id → new-id map per domain that every relation is rewritten through; many-to-many relations connect the new rows, an environment's adversaries get their join rows. A second pass rewrites each formatted field's record links through the same maps (`remapRecordLinks`; a link to a row the file does not hold keeps its text and loses the link) and creates the ADR-0011 inline rows.
  - **An install that already has a world:** the archive's root is created as a child of the existing root, unpositioned, so the app keeps its one root (the DM chose this on 2026-12-16, over a second root or refusing the import).
  - _Added 2026-12-23 (TD-176):_ the places must have one root, a region (`severalRoots`, `rootNotRegion`), and on an install with no world its map must be there and be an image (`rootMapMissing`): without it the app could not open the imported world.
  - **Not written here:** images (`imageId`, `mapImage`) are T6, through the existing upload pipelines; reveals never travel (§3).
  - **Checked against Postgres** with a throwaway database: an archive exported from the seeded and E2E databases imported whole, twice, the second time under the first one's root.
- [x] **T6** — Images through the existing pipelines, the import page, and the E2E round trip. _(test: export → import into the empty E2E world → export, compared up to ids)_
  - _Done 2026-12-16._ **Images:** `storeArchiveImages` runs before the transaction opens, since files are not transactional. A record image goes through `storeRecordImage` (re-encoded to WebP, new keys). A map is sniffed by its bytes, as the map upload's content types and 10 MB cap allow, and stored as uploaded under a new key (ADR-0008). Anything the pipelines refuse is left out, its record imported without it, and listed in the result's `missingImages` (§9, answer 10). If the transaction fails, `discardArchiveImages` deletes what was stored. `writeSetting` gives each stored image a new `recordImage` row and each map its new key. One image named by two rows is refused (`sharedImage`): `imageId` is unique.
  - **The page** is `/dashboard/<system>/import`, linked from the overview's header beside the export, the DM's alone (the proxy's player allow-list, then `requireDmPage`). `ImportSettingForm` takes the archive through `FileDropZone` (which gained `accept`), shows the dry run's counts, the names that will exist twice and the images left out, or every problem worded from its code (`common.import.problems`), and writes only on "Importa". The dry run decodes each image as the import will (`checkArchiveImages`, in memory, nothing stored), so an image the pipeline refuses is named in the summary before the DM confirms — the DM's choice on 2026-12-16, over a faster dry run that named it only afterwards.
  - **The E2E round trip** (`e2e/export.spec.ts`) cuts the downloaded zip down to one faction and one NPC with a portrait and a record link, imports it through the page, exports again and compares the rows up to ids: new ids, the NPC's faction and link pointing at the new faction, the portrait re-encoded. Not the whole setting: a second copy of every seeded record would leave later specs finding each name twice. Places and the existing-world case were checked against Postgres in T5 and are covered by `writeSetting.test.ts`.
  - **Timing:** 2,700 rows (300 places, 600 landmarks, 300 factions, 1,500 NPCs with links) wrote in 3.9 s against local Postgres, far inside the 120 s bound.

## 11. Outcome

Shipped 2026-12-16 as specified. Export: a record or list as Markdown (T1), the whole setting as one zip (T3, ADR-0024). Import: read safely with a dry run (T4), written in one transaction that always creates (T5), images through the upload pipelines and a page for it (T6). Two things were left for the DM, both settled on 2026-12-16: the DPCGL attribution in `NOTICE.md` for Daggerheart SRD references (T3) is the licence's standard statement, and the dry run decodes images too, so a refused image is named before the import.
