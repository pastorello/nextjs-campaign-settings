# Technical Debt Register

**Last updated:** 2026-12-22
**What this file is for:** deciding what to work on next. It carries the summary table and the write-ups of items that are **still open** — nothing else. Every closed item's full write-up lives in [`TECH_DEBT_ARCHIVE.md`](./TECH_DEBT_ARCHIVE.md), which is where to look for whether something was already tried and rejected.

**Twenty-seven items are open: TD-161 – TD-167 and TD-169 – TD-188.** TD-161 – TD-167 were filed 2026-11-05 with Storybook (ADR-0021) by the last batches of TD-156 (archived), which found them as axe findings. TD-168, found on 2026-12-15 by SPEC-038 T1's phone-width check, was fixed the same day and is archived. Every item the earlier batches found, TD-157 to TD-159, and the two found beside them, TD-155 and TD-160 (an E2E time budget), was filed and closed the same day and is archived with the rest. TD-157, found by batch 1, undid half of TD-155. TD-169 was filed on 2026-12-16 by SPEC-038 T2. TD-170 was filed on 2026-12-16 by SPEC-034 T5. **TD-171 – TD-188 come from a whole-repo audit on 2026-12-22**: each finding was confirmed by a second, adversarial reader against `main` at `db9eee09`, and the DM chose to fix all of them. They are numbered in the order they are being worked, one PR each, merged before the next starts; check the cited lines against the current code first, since they may have moved. The audit's twenty smaller findings were deliberately not filed. The next thing found goes in as TD-189.

**Scope note.** TD-01 – TD-22 came out of the 2026-07-22 audit; TD-23 onward were found while doing the work, which is why the numbering is chronological rather than thematic. Each item is sized to be completable in one focused session.

**TD-47 – TD-57 and TD-60 have no write-up here, and that is not an oversight to fix.** Three different situations, verified 2026-08-08:

- **TD-47 – TD-55: nothing to transcribe.** A 2026-08-06 merge commit ("docs: record TD-47 – TD-57 from the 2026-08-04 audit pass", PR #80) claimed to record them; its actual diff added only `.env.example` and `dependabot.yml`. No PR, commit or doc anywhere in this repo's history says what these nine were about — most likely an external audit session (a Cowork pass, per `CLAUDE.md`'s "Bringing research into the codebase") whose findings were never committed.
- **TD-56 and TD-57 shipped as code but never got an entry.** They are the `.env.example` and `dependabot.yml` work in that same PR. The fixes are live; only the register entry is missing, and reconstructing one after the fact would be a guess.
- **TD-60 was never claimed by anything** — a skipped number.

**Do not re-litigate any of this by writing entries**, and do not reuse these IDs for new items; skip to the next free number, so a rediscovered write-up (if one ever surfaces) has an unambiguous home.

---

## Legend

| Severity    | Meaning                                                                    |
| ----------- | -------------------------------------------------------------------------- |
| 🔴 Critical | Security hole, data loss risk, or the project does not build/run correctly |
| 🟠 High     | Breaks something a normal five-minute walkthrough of the app would hit     |
| 🟡 Medium   | Real quality problem, not immediately visible                              |
| 🟢 Low      | Polish                                                                     |

Effort: **S** ≈ under 1h · **M** ≈ 1–3h · **L** ≈ half a day or more.

## Summary

| ID     | Item                                                                                         | Severity    | Effort | Phase |
| ------ | -------------------------------------------------------------------------------------------- | ----------- | ------ | ----- |
| TD-161 | The map upload dialog has no accessible name                                                 | 🟢 Low      | S      | 5     |
| TD-162 | A place's entity list repeats each name as image alt text                                    | 🟢 Low      | S      | 5     |
| TD-163 | The destructive removal choice fails contrast when selected                                  | 🟢 Low      | S      | 5     |
| TD-164 | The map error screen's "Riprova" button fails contrast                                       | 🟢 Low      | S      | 5     |
| TD-165 | The vendored map starter components fail four axe rules                                      | 🟢 Low      | M      | 5     |
| TD-166 | The map's context menu is a `menu` of buttons, with a faint heading                          | 🟢 Low      | S      | 5     |
| TD-167 | The landmark panel has unnamed selects and a faint empty state                               | 🟢 Low      | S      | 5     |
| TD-169 | Two filter and attach selects are still the browser's                                        | 🟢 Low      | M      | 5     |
| TD-170 | The Lighthouse TTFB budget is Lighthouse's pass line, not the CI baseline                    | 🟢 Low      | S      | 5     |
| TD-171 | `sortFields` from the URL is trusted: a player sorts by hidden data, bad JSON crashes a list | 🔴 Critical | S      | 5     |
| TD-172 | A Server Action POST lets a player render any DM-only page                                   | 🔴 Critical | S      | 5     |
| TD-173 | Place titles become HTML in the map's Leaflet tooltips                                       | 🔴 Critical | S      | 5     |
| TD-174 | The import's zip-bomb caps run after each entry is fully inflated                            | 🔴 Critical | M      | 5     |
| TD-175 | Setting import is a Server Action, so any archive over 1 MB fails                            | 🟠 High     | M      | 5     |
| TD-176 | Importing into an empty install can leave the world unreachable                              | 🟠 High     | S      | 5     |
| TD-177 | Deleting a place leaves its child areas' footprints behind                                   | 🟠 High     | S      | 5     |
| TD-178 | Dragging a landmark skips the sibling-area placement check                                   | 🟡 Medium   | S      | 5     |
| TD-179 | EntityForm has no pending state and no catch                                                 | 🟠 High     | S      | 5     |
| TD-180 | New inline rows take position `length + 1`, which collides after a delete                    | 🟡 Medium   | M      | 5     |
| TD-181 | A password reset does not end the account's existing sessions                                | 🟡 Medium   | S      | 5     |
| TD-182 | Login timing reveals which emails have accounts                                              | 🟡 Medium   | S      | 5     |
| TD-183 | The cross-search total is capped at 30 but shown as the full count                           | 🟢 Low      | S      | 5     |
| TD-184 | Column sort arrows show filter state, and SortableHeader duplicates useFilterController      | 🟢 Low      | S      | 5     |
| TD-185 | NPC and deity `assignLocation` are identical 103-line files                                  | 🟢 Low      | S      | 5     |
| TD-186 | Dead client-side list helpers in `app/lib/utils`                                             | 🟢 Low      | S      | 5     |
| TD-187 | Three dependencies nothing imports                                                           | 🟢 Low      | S      | 5     |
| TD-188 | Map images are served with no Cache-Control                                                  | 🟢 Low      | S      | 5     |

**All 134 closed rows moved to the archive on 2026-09-22**, with the write-ups they
index — see [`TECH_DEBT_ARCHIVE.md`](./TECH_DEBT_ARCHIVE.md)'s _Index of every closed
item_. That list is the work queue, not a history of the project.

---

## Closed items — TD-01 through TD-155

Everything the 2026-07-22 audit found, plus everything found while doing the work through 2026-09-19, is closed: correctness, security, dead code, formatting, CI, accessibility, the metadata-layer types, the identifier rename, the bilingual UI, the migration drift, the E2E harness, the coverage sweep that crossed Phase 2's 70% gate, the whole SPEC-004 map/world-tree run, the clean-checkout `pnpm test` gap, the metadata layer's unguarded field-name collision, description fields rendering as unsanitised HTML, the entity-location read path duplication, the deity/magic-item/faction mutation coverage gap, SPEC-016/017's map work, and the September 2026 quality, accessibility and copy sweep (TD-112 – TD-146). The archive's _Index of every closed item_ carries the summary row for each.

**Each item's full write-up — what was found, why, the fix — is in [`TECH_DEBT_ARCHIVE.md`](./TECH_DEBT_ARCHIVE.md)**, moved there in six passes (TD-01–TD-36 on 2026-08-01, TD-37–TD-75 on 2026-08-08, TD-76 and TD-77 on 2026-08-13, TD-80 on 2026-08-17, TD-81–TD-102 on 2026-08-31, and the remaining fifty-one on 2026-09-22), plus TD-147 to TD-150 on 2026-09-30, the day TD-148 to TD-150 were filed, TD-151 and TD-152 on 2026-10-01, each filed and closed the same day, TD-153 on 2026-10-12 (filed 2026-10-01), TD-154 on 2026-10-15, filed and closed the same day, TD-155 on 2026-11-05, likewise, and TD-168 on 2026-12-15, filed and closed the same day. Nothing was deleted; the archive keeps every "(original)" problem framing exactly as recorded, per the policy in [`docs/README.md`](./README.md#keeping-them-honest).

---

## Open items

### TD-161 🟢 The map upload dialog has no accessible name

**Filed 2026-11-05** by TD-156 batch 4. `MapUploadControl` opens its dialog with `title=""`, on purpose: the file input already has a label, and a title would duplicate it (the comment in the file says so). But Headless UI names the dialog from its title, so the dialog itself has none: axe `aria-dialog-name`. All three stories of `MapUploadControl` carry `a11y: { test: "todo" }`.

**Fix:** give `Modal` a way to name the dialog without printing a visible title (an `aria-label`), or title it "Carica la mappa". Then drop the `todo`.

### TD-162 🟢 A place's entity list repeats each name as image alt text

**Filed 2026-11-05** by TD-156 batch 4. `PlaceEntityList` renders `RecordThumbnail` (whose `alt` is the record's name) right beside the same name as text: axe `image-redundant-alt`. Only the `Listed` story of `PlaceEntityList` has a portrait, and carries `todo`.

**Fix:** pass an empty `alt` where the name is adjacent (a `RecordThumbnail` prop), keeping the name as alt where the image stands alone. Check the other lists that put a thumbnail beside its name.

### TD-163 🟢 The destructive removal choice fails contrast when selected

**Filed 2026-11-05** by TD-156 batch 4. In `RemovalOutcomeChoices` the "Elimina definitivamente" label is `text-red-600`, and a selected row is `bg-indigo-50`: under 4.5:1 (`color-contrast`). It shows in the `DestructiveChosen` story, which carries `todo`.

**Fix:** `text-red-700` for the destructive label, as TD-155 did elsewhere. Then drop the `todo`.

### TD-164 🟢 The map error screen's "Riprova" button fails contrast

**Filed 2026-11-05** by TD-156 batch 4. `MapErrorBoundary`'s "Riprova" is white on `bg-blue-500`, 3.76:1 against 4.5:1. It is live code, `GeographyExplorer` wraps the map in it. The `Failed` story carries `todo`.

**Fix:** `bg-blue-600` (check its hover), then drop the `todo`.

### TD-165 🟢 The vendored map starter components fail four axe rules

**Filed 2026-11-05** by TD-156 batch 4. All in the vendored, unwired `app/modules/maps/components/map/`, which is not to be edited without asking (CLAUDE.md, "unused is not dead"), so this item exists to decide, not to fix blindly:

- `MapTileSwitcher`: the main button's `aria-label` ("Tile layer options") does not contain its visible text (`label-content-name-mismatch`).
- `MapDetailsPanel`: the "Directions" label is white 10px text on teal, 3.66:1 (`color-contrast`).
- `MapSearchBar`: the results `listbox` holds buttons, not `option`s (`aria-required-children`).
- `MapMain` mounts `MapTileSwitcher`, so its one story inherits the first.

Those stories carry `todo`. **Decide** whether each is fixed, or the component is deleted if the DM confirms it will never be wired. `MapMain` also asks OpenStreetMap for tiles; its story answers them with Leaflet's `getTileUrl`, since a story may not reach the network.

### TD-166 🟢 The map's context menu is a `menu` of buttons, with a faint heading

**Filed 2026-11-05** by TD-156 batch 4. `MapContextMenu` is `role="menu"`, but its entries are plain `<button>`s and a search input: `aria-required-children`. The picker's group headings ("Su questa mappa") are `text-gray-400` on white, 2.6:1. Every open story of the file carries `todo`.

**Fix:** either `role="menuitem"` on the entries (and arrow-key handling that already exists) or drop `role="menu"` for a labelled group of buttons; `text-gray-600` on the headings.

### TD-167 🟢 The landmark panel has unnamed selects and a faint empty state

**Filed 2026-11-05** by TD-156 batch 4. In `MapPOIPanel`'s form the kind and category `<select>`s sit under a `<label>` with no `htmlFor` (`select-name`), and the empty state's subtitle is `text-gray-400`, 2.6:1. The `Add`, `Edit` and `Empty` stories carry `todo`.

**Fix:** associate the labels (`htmlFor`/`id`), `text-gray-600` on the subtitle.

### TD-170 🟢 The Lighthouse TTFB budget is Lighthouse's pass line, not the CI baseline

**Filed 2026-12-16** by SPEC-034 T5. Simulated LCP turned out blind to server render time (a 2 s delay in a Server Component left it at ~265 ms), so `lighthouserc.js` asserts the document's observed `server-response-time` too. Its budget is 600 ms, Lighthouse's own pass line, because no baseline existed when it was added; the other budgets follow SPEC-034 §9 Q4 (baseline + margin). The job summary's "TTFB ms" column now records the baseline on every run.

**Fix:** after a few green runs on `main`, set `server-response-time` per page to the highest CI median + 20% (with a floor if the medians are a few milliseconds, as TBT has), and record the numbers in SPEC-034 §11.

### TD-169 🟢 Two filter and attach selects are still the browser's

**Filed 2026-12-16** by SPEC-038 T2, which moved the calendar's selects onto the styled `Select` and checked the rest of the app's native ones. Two were left native with no design reason to stay, only scope: `LocationFilterControl` (the zone and place filters of the list toolbars) and `AttachEntityButton` (the map popover's "Collega" pair). Neither sits on a calendar, history, world-creation or map-upload page, which is where SPEC-038 §8 checks; both show the browser's arrow. The header's switchers and `SelectButtonery`'s long-group select stay native on purpose, with the reason written beside them.

**Fix:** move both onto `Select` (with `keepOrder` where the order is meaningful), and give their unit tests, stories and the e2e specs that call `selectOption` on them (`map-landmark-popover`, `record-images`, `map-move-between-maps`) a click-the-option step, as SPEC-038 T2 did for `campaign-calendar`.

### TD-171 🔴 `sortFields` from the URL is trusted: a player sorts by hidden data, bad JSON crashes a list

**Filed 2026-12-22** by the whole-repo audit (its findings 2 and 13). Two halves of one untrusted input:

- **Player leak.** `readerQueryInput` (`app/lib/data/visibility/readerQuery.ts:26-44`) strips only the `dmOnly` sort keys, and `getQuery` (`app/lib/data/getQuery.ts:100-105`) copies every key and direction into Prisma's `orderBy`. The rows blank a hidden zone or faction; the order does not. `/dashboard/dnd5e/npc?sortFields={"location":"asc"}` groups the NPCs who share a hidden zone, `{"faction":"asc"}` sorts a hidden faction's "none" apart from a real null, and `{"sceneCreatures":{"_count":"desc"}}` ranks the revealed NPCs by the DM's private encounter rows.
- **Crash.** `validateParams` (`app/lib/data/validateParams.ts:52-56`, and the array branch near `:28`) runs `JSON.parse` in a Zod `.transform` placed after `.catch(null)`. Zod 4 does not catch a throwing transform, so `?sortFields=x` or `?classes=abc` renders the error page, and `/api/export/spells?sortFields=x` returns 500. `readerQuery.ts:55`'s comment ("a malformed value becomes no sort") is false.

**Fix:** for a player, drop `sortFields` entirely in `readerQueryInput` and delete `withoutSortTerms` — players never get a sort control (`SortableHeader` renders only in the DM's admin table). For everyone: `try { return JSON.parse(val) } catch { return null }` at both parse sites, and in `getQuery` keep only entries whose direction is `"asc"` or `"desc"` and whose key passes `isKeyOfItem(field, pageMetaFields)`. Tests: a player's `{"location":"asc","faction":"asc"}` yields no sort (`readerQuery.test.ts`); malformed `sortFields` and an object direction yield the default order (`getQuery.test.ts`). Fix the comment at `readerQuery.ts:55`.

### TD-172 🔴 A Server Action POST lets a player render any DM-only page

**Filed 2026-12-22** by the audit (finding 1). `proxy.ts:172` skips the player rewrite for any request carrying a `next-action` header (`isServerAction`, `:62-67`), so that a player can sign out from the 403 page. But when an action sets a cookie, Next re-renders the POSTed URL into the response, and the DM-only pages read their data unguarded (`campaign/[campaignId]/page.tsx` → `fetchCampaignById`), relying on the rewrite: ADR-0020 and `requireDmPage.ts:13-15` both say a layout guard does not stop page data. `selectCampaign` is callable by any player, sets a cookie, and is in every dashboard page's bundle. A player who POSTs it to `/dashboard/dnd5e/campaign/1` gets campaign 1's notes and ladder, even another table's. The same should hold for `world/`, `treasures/`, `adventure/`, `adversaries/`, `environments/` and `loot/` (not verified one by one). `proxy.test.ts:164` pins the hole.

**Fix:** drop `!isServerAction(req) &&` at `proxy.ts:172` and delete `isServerAction`. The rewritten POST lands on `/[locale]/access-denied`, whose `forbidden.tsx` carries `SignOutButton`, so sign-out keeps working. Change `proxy.test.ts:164` to expect the rewrite on a DM-only path and pass-through on a `PLAYER_PAGES` path, and add an e2e in which a player signs out from a DM-only URL. Fallback if sign-out breaks: `await requireDmPage()` as the first line of each DM-only `page.tsx`.

### TD-173 🔴 Place titles become HTML in the map's Leaflet tooltips

**Filed 2026-12-22** by the audit (finding 3). `app/modules/maps/hooks/useNavigableChildren.ts` passes the raw `child.title` to `bindTooltip` for areas (permanent tooltip, near `:253`) and pins (near `:300`). Leaflet 1.9 sets string content with `innerHTML`. Titles are only `z.string().min(1)`, from the form and from the SPEC-033 import, and there is no CSP. A title such as `<img src=x onerror=…>` runs in every viewer's browser: players on their read-only map, and the DM with DM rights.

**Fix:** bind an element, one per layer: `const label = document.createElement("span"); label.textContent = child.title;`. Test: a title containing `<b>` reaches the tooltip as text.

### TD-174 🔴 The import's zip-bomb caps run after each entry is fully inflated

**Filed 2026-12-22** by the audit (finding 5). `app/lib/import/unzipEntries.ts` pushes the whole zip to fflate's `Unzip` in one call (near `:144`), so each entry's whole compressed payload reaches `UnzipInflate.push` at once and is inflated into a growing buffer before `ondata` checks the cap (`:122-135`). `UnzipInflate` has no `terminate`, so `file.terminate()` does nothing, and a data descriptor or a false declared size skips the pre-check. About 1 MB of deflated zeros becomes about 1 GB, enough to get the Node process killed. The existing "bomb" test passes only because its 5 MB fits in memory. SPEC-033 §5 and ADR-0024 promise the opposite.

**Fix:** push in 16 KB slices, stop at the first problem, and replace `terminate()` with a per-file `stopped` flag that `ondata` checks, so later chunks add no duplicate problems. Test: a 300 MB zero entry with a falsified size and a 1 MB cap is refused without being inflated. Lands before TD-175, which raises the reachable archive size.

### TD-175 🟠 Setting import is a Server Action, so any archive over 1 MB fails

**Filed 2026-12-22** by the audit (finding 4). `previewSettingImport` and `importSetting` are `'use server'` actions that receive the zip as FormData. Next's default Server Action body limit is 1 MB and `next.config.ts` does not raise it, so a setting with one map gets HTTP 413 and the generic "failed" step; the 200 MB `maxArchiveBytes` is unreachable. Raising `bodySizeLimit` alone would not do: the import posts to a dashboard URL, which `proxy.ts` matches and buffers to at most 10 MB. The e2e uploads a few-KB zip, so CI cannot see it. ADR-0017 already gives the 1 MB cap as the reason uploads are route handlers.

**Fix:** one route handler, `POST app/api/import/route.ts` (`?dryRun=1` for the preview), calling `requireApiDm()` before `request.formData()` as `app/api/maps/upload` does, then the existing logic with `'use server'` removed. The duplicated file and size guard (`previewSettingImport.ts:35-51`, `importSetting.ts:72-87`) then exists once. `ImportSettingForm` keeps its props, defaulting to fetch wrappers. Test with an archive over 1 MB. After TD-174.

### TD-176 🟠 Importing into an empty install can leave the world unreachable

**Filed 2026-12-22** by the audit (finding 6). On an empty install, `app/lib/data/import/writeSetting.ts:305-342` writes the archive's parentless places as roots without checking that the result is a world the app can show. `fetchRootPlace` wants a `region` root with a map: a root map listed in `missingImages` or refused by the byte sniff is written with `mapImage` null, a city, plane or dungeon root is not a region, and two parentless places make two roots. The geography page then says "no world yet", and `createRootPlace` answers `worldAlreadyExists`. No UI path is left.

**Fix:** in `checkArchiveRelations`, refuse an archive without exactly one parentless place of kind `region`. Add a `rootMapMissing` problem, raised in both preview and import when the install has no root and the archive root's map is absent or refused, before `storeArchiveImages` runs. Test the empty install with a missing root map.

### TD-177 🟠 Deleting a place leaves its child areas' footprints behind

**Filed 2026-12-22** by the audit (finding 7). `app/lib/data/maps/deletePlace.ts:69` moves the children to the grandparent with `lat` and `lng` null but keeps `footprint`; `unplacePlace.ts:63` clears all three. The placement checks treat any sibling with a footprint as an area, so the invisible outline refuses valid placements on the grandparent's map, and placing the child again draws its old polygon from the deleted map.

**Fix:** add `footprint: Prisma.JsonNull` to the child-zone `updateMany`, and to `deletePlace.test.ts:88`'s expected data.

### TD-178 🟡 Dragging a landmark skips the sibling-area placement check

**Filed 2026-12-22** by the audit (finding 9). `app/lib/data/maps/updatePoi.ts:42-55` writes `lat` and `lng` with no check, while `createPoi`, `placeLandmark` and `updateZonePosition` all run `checkPointPlacement` (SPEC-009 §7: the server check is the rule). A landmark dragged into an area is accepted, and from then on `checkAreaPlacement`'s `findSwallowedPins` refuses every edit of that area's outline.

**Fix:** when both `lat` and `lng` are given, read the row's `zoneId` and run `checkPointPlacement({ parentId: zoneId, point: [lat, lng] })`, returning its errors; the client already reverts on `!result.ok`. Test in `updatePoi.test.ts`.

### TD-179 🟠 EntityForm has no pending state and no catch

**Filed 2026-12-22** by the audit (finding 8). `app/features/records/forms/EntityForm.tsx` (the shell of about nineteen record forms) awaits the mutation with no saving flag and no `try`. The submit button stays enabled, so a double-click runs two creates and makes two rows. A mutation that throws (`requireDm`'s `UnauthorizedError`, `toDatabaseError`) goes to `[system]/error.tsx`, which unmounts the form and loses the input. `useMutationSubmit` (TD-126) already handles both for the bespoke forms. Related: coerce-integer validators such as `dhClassMeta.ts:19` have no int4 maximum, so 3000000000 passes Zod and overflows Postgres.

**Fix:** use `useMutationSubmit()` in `EntityForm` and pass `isPending={isSaving}` to `FormActions`; give the coerce-integer validators `.max(2_147_483_647)`, as `campaignCalendarMeta.ts:61` does. Test a rejected mutation.

### TD-180 🟡 New inline rows take position `length + 1`, which collides after a delete

**Filed 2026-12-22** by the audit (finding 14). Scenes, creatures, loot and adventures (`SceneList.tsx:79`, `SceneCreatureList.tsx:82`, `LootList.tsx:67`, `AdventureLadder.tsx:74`) and the five Daggerheart inline lists (`createDhClassFeature.ts:34-42` and its siblings; a subclass feature's tier move uses `tierSize(tier) + 1`) send `items.length + 1` from the client. Deletes leave gaps and the reads order by position alone, so A(1), C(3) plus a new D gives two rows at 3, whose order can flip between loads. `pinRecord.ts:70-75` and `copyAdventure.ts` already compute `_max + 1` on the server.

**Fix:** compute `(_max.position ?? 0) + 1` per parent (and tier) on the server in every inline-collection create and in `updateDhSubclassFeature` on a tier change, drop `position` from the client calls, and add `{ id: "asc" }` as the second `orderBy` key in the reads. Test: delete, create, and the new row is last.

### TD-181 🟡 A password reset does not end the account's existing sessions

**Filed 2026-12-22** by the audit (finding 11). The jwt callback (`app/lib/auth/sessionCallbacks.ts:28-45`) re-reads only `role` and `active`, and `setAccountPassword` and `changeOwnPassword` write only the hash. A session stolen before the reset keeps working, since Auth.js rolls the expiry while the session is used. Only disabling the account ends it, and nothing tells the DM so.

**Fix:** at sign-in, put a short fingerprint of `users.password` in the token (sha256, 16 characters; the token is a JWE); in the refresh, select `password` and return null when the fingerprint differs. Side effect: changing one's own password signs that session out. Test in `sessionCallbacks.test.ts`.

### TD-182 🟡 Login timing reveals which emails have accounts

**Filed 2026-12-22** by the audit (finding 12). `app/lib/auth/authorizeCredentials.ts:36-43` returns at once for an unknown email and runs a cost-10 `bcrypt.compare` for a known one, so the response time sorts emails into registered and not. That undoes `requestDmAccount`'s answer-alike design. There is no rate limit yet (SPEC-012 F5).

**Fix:** always compare, against a module-level dummy hash when the user does not exist, then `if (user && passwordsMatch && user.active) return user`. Test that bcrypt runs for an unknown email.

### TD-183 🟢 The cross-search total is capped at 30 but shown as the full count

**Filed 2026-12-22** by the audit (finding 15). Each searcher is a `fetchFiltered*` call returning at most `DEFAULT_ITEMS_PER_PAGE` (30) rows, and `capGroup` (`app/lib/data/search/searchAllDomains.ts:236-239`) sets `total: items.length`. `SearchResultGroup` shows it as the full count, so 45 matching spells read "(30)" and "see all 30".

**Fix:** when `items.length === DEFAULT_ITEMS_PER_PAGE`, mark the group capped and render "30+", with no count queries; fix `SearchDomainGroup`'s doc comment.

### TD-184 🟢 Column sort arrows show filter state, and SortableHeader duplicates useFilterController

**Filed 2026-12-22** by the audit (finding 16). `app/features/records/list/SortableHeader.tsx:73` passes the column's filter state (`queryValue !== null`) as `SortButton`'s `isActive`, and the direction comes from the global `sort` param. A sorted column shows no arrow, a filtered one shows a false arrow, and the next sort on another column starts from the leftover direction. Lines 66-82 repeat `useFilterController.ts:21-54`.

**Fix:** derive this column's direction from its own `sortFields` entry, take the filter state from `useFilterController(fieldKey)`, and keep only `onSort` (about 25 lines fewer). Test the icon.

### TD-185 🟢 NPC and deity `assignLocation` are identical 103-line files

**Filed 2026-12-22** by the audit (finding 18). `app/lib/data/npc/assignLocation.ts` and `app/lib/data/deities/assignLocation.ts` differ only in their comments, and each says "change both or neither".

**Fix:** one shared function, in its own file, taking what differs (the Prisma delegate and the revalidation target); the two files become thin calls, and their existing tests keep passing.

### TD-186 🟢 Dead client-side list helpers in `app/lib/utils`

**Filed 2026-12-22** by the audit (finding 17). `sortByField`, `filterByMeta`, `createEmptyArray` (returns `[]` on every branch, with Italian comments), `isObjectArray`, `isNumberArray`, `isStringArray`, `isValidFunction` and the `Indexable` type predate Prisma-side filtering. Only their own tests and each other reference them; knip's `project` covers only `app/components` and `app/features`, so it cannot see them. Dead rather than unwired, and the DM approved deleting them on 2026-12-22.

**Fix:** delete them with their tests (about 338 lines, including `__test__/utils/createEmptyArray.test.ts`) and their rows in `docs/TESTING.md`.

### TD-187 🟢 Three dependencies nothing imports

**Filed 2026-12-22** by the audit (finding 19). `@radix-ui/react-dialog` (only in `.storybook/main.ts:13`'s optimiser list; `vaul` brings its own copy), `autoprefixer` (Tailwind v4's `@tailwindcss/postcss` prefixes on its own) and `ts-node` (the scripts run through `tsx`). knip's `ignoreDependencies: [".*"]` hides them.

**Fix:** remove the three from `package.json`, and `"@radix-ui/react-dialog"` from `.storybook/main.ts`.

### TD-188 🟢 Map images are served with no Cache-Control

**Filed 2026-12-22** by the audit (finding 20). `app/api/maps/[id]/image/route.ts:31-33` sends only `Content-Type`. Map ids are fresh UUIDs per upload and never rewritten, yet browsers refetch up to 10 MB on every load.

**Fix:** `Cache-Control: private, max-age=31536000, immutable` (private, because the route is access-checked). Check first that nothing writes new bytes under an existing id. Test the header.
