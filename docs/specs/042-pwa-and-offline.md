# SPEC-042: Installable app and offline reading at the table

- **Status:** Draft 2026-12-17 — every question in §9 needs the DM's answer before this is agreed.
- **Date:** 2026-12-17
- **Phase:** 5 (`docs/ROADMAP.md`, "PWA / offline for table use without reliable wifi")
- **Related:** [SPEC-012](./012-publishing-and-internet-exposure.md) (publishing on the DM's VPS — deferred, and the likely prerequisite, §9 Q1) · [SPEC-022](./022-accounts-roles-and-party-visibility.md) / [ADR-0020](../adr/0020-roles-in-the-session-and-four-guards.md) (who may read what; a cache must not widen it) · [ADR-0008](../adr/0008-map-image-storage.md) and [ADR-0017](../adr/0017-record-images.md) (map and record images behind authenticated routes) · [SPEC-034](./034-lighthouse-in-ci.md) / [ADR-0023](../adr/0023-lighthouse-ci-with-lhci.md) (the performance budgets a service worker must not break) · [SPEC-013](./013-campaign-management.md) (the adventure, the natural unit to take to the table) · a new ADR on the service worker and its caching strategy (T1; ADR-0027, reserved for it since ADR-0026 goes to SPEC-039)

---

## 1. Problem

**At the table the DM reads the setting, and the setting is only reachable over the network.** During a session the DM looks things up — the NPC the party just met, the inn's description, the map of the district, the adventure's scenes. Games happen in a friend's flat, a club room or a games shop, where the wifi is weak, shared or absent, and a phone on mobile data drops in and out. Every page here is server-rendered from Postgres (ADR-0004), so with no connection the app shows the browser's offline error page, even for a page the DM opened ten minutes earlier.

Opening the app is also clumsier than it needs to be on a tablet or phone: it lives in a browser tab, behind the browser's chrome, with no icon on the home screen.

This is not a play-time tool in the sense of ROADMAP's _Explicitly not planned_: nothing here tracks a fight, rolls dice or changes during play. It makes the setting the DM already built **readable** where the DM is when they need it.

## 2. Goal

The DM can install the app on a phone or tablet, prepare an adventure for the table while connected, and then read that adventure and everything it links to — records, places, maps — with no connection at all, while the app says plainly that it is offline and that editing waits for the network.

## 3. Non-goals

- **Editing offline.** No offline write queue, no background sync, no conflict resolution. Every Server Action needs the network; offline, the controls that write are disabled with a reason. A queue of writes replayed later is the "real-time collaboration" problem ROADMAP already rejects, in miniature.
- **Search offline.** `searchAllDomains` runs in Postgres. Offline, the search box says it needs the network; no client-side index is built (§9 Q5 asks whether a small one is wanted).
- **The whole setting offline.** Only what the DM opened, or explicitly prepared (§5), is available. Mirroring the database into the browser is out of scope.
- **A native app or an app store.** ROADMAP's "A mobile app" entry stands: this is the same responsive web app, made installable.
- **Push notifications, share targets, background fetch.** Nothing in a single-DM setting builder needs them.
- **Players offline.** A player can install the app too, but this spec designs for the DM's table use; the player's view gets whatever the cache-as-you-browse rule gives it, under the same isolation rules (§5 Security), and nothing more (§9 Q6).
- **Making the app reachable at all.** Hosting it on a domain with HTTPS is SPEC-012's job. This spec depends on it (§9 Q1) but does not do it.

## 4. User stories

- As a DM, I want to add the app to my tablet's home screen so that it opens like an app, full screen, without the browser's address bar.
- As a DM, I want to prepare tonight's adventure for offline use before leaving home so that its scenes, NPCs, places and maps open at the table even with no signal.
- As a DM, I want any page I opened recently to open again offline so that losing the wifi mid-session does not lose the page I was on.
- As a DM, I want the app to tell me when I am offline and when a page I am reading may be stale so that I never mistake an old copy for the current one.
- As a DM, I want editing to be clearly unavailable offline rather than to fail after I typed a paragraph so that I do not lose work.
- As a DM sharing a device, I want signing out to remove what was cached so that the next person cannot read my campaign's DM-only pages.

## 5. Behaviour

**Installing**

1. The app serves a web app manifest: name and short name from the catalogues (both locales), the parchment theme colour and background from SPEC-035's tokens, standalone display, and icons at the sizes the platforms ask for (including a maskable one).
2. On a supported browser the browser's own install prompt appears; the app adds no install banner of its own (§9 Q7).
3. The installed app opens on the dashboard of the last-used locale; a signed-out start goes to `/login` as today.

**Preparing an adventure for the table**

1. On an adventure's page the DM finds one action, "Disponibile offline" / "Available offline". It is DM-only.
2. Choosing it fetches, while online, the adventure page and every page it links to one hop away: its scenes, the creatures' and NPCs' pages, the places its scenes are anchored to, their maps (images included) and the records linked from its formatted text. A progress indicator counts pages; it can be cancelled.
3. When it finishes, the adventure shows a mark "Salvata per l'offline il …" with the date and time, and an action to refresh or remove it.
4. Preparing again refreshes every page in the set. Removing it drops the set's pages from the cache unless something else keeps them.

**Cache-as-you-browse**

1. Every authenticated page the user opens while online is kept, so that it reopens offline. Online, the network always wins: a page is never shown from cache while the server can answer (§9 Q3 records the choice of network-first over stale-while-revalidate).
2. Images the page used (record images, map images) are kept with it.
3. Kept pages expire after a limit (§9 Q4) and the oldest are evicted first when the storage budget is reached; prepared adventures are evicted last.

**Offline**

1. A persistent, unobtrusive band says "Offline — stai leggendo una copia salvata il …" with the time that copy was fetched.
2. Navigating to a page that is in the cache shows it. Navigating to one that is not shows an offline page in the app's own style (not the browser's) that says so and lists the prepared adventures as a way back.
3. Every control that writes — save, delete, create, reorder, upload, the map's editing tools — is disabled with the reason as its label or tooltip. A form already open keeps what was typed but cannot submit.
4. Search, export and import say they need the network.
5. When the connection returns the band goes away; the page on screen is not reloaded behind the DM's back, but the next navigation fetches fresh pages.

**Updates**

1. A new deployment installs a new service worker in the background. The app then offers "Nuova versione disponibile — ricarica"; it does not reload on its own while the DM is reading.

**Security and roles**

1. The cache belongs to the signed-in account. Signing out deletes every cached page and image before the sign-in page appears.
2. Signing in as a different account on the same device never shows the previous account's cached pages: a cache entry is tied to the account that fetched it.
3. A player's cached pages are what the server sent that player (`getVisibilityScope()`); the cache never upgrades a player to DM-only content, because it only stores responses the server already rendered for that session.
4. Offline, there is no server to check that the session is still valid. A cached page opens offline for as long as it is in the cache, even if the session expired meanwhile; this is the accepted trade-off, bounded by the expiry limit (§9 Q4) and by sign-out clearing everything.
5. Nothing that is `Cache-Control: no-store` today (the export archive) is cached.

**Edge cases**

| Situation                                                | Expected behaviour                                                                                                                    |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| No HTTPS (the app reached over plain `http://` on a LAN) | Service workers do not register outside a secure context. The app works exactly as today, online only, and installing is unavailable. |
| Storage quota refused or nearly full                     | Preparing an adventure reports how much it could not keep and does not mark it as fully prepared.                                     |
| A prepared page was deleted on the server                | Offline it still shows the saved copy, with its date. The next online visit gets the server's 404 and drops the copy.                 |
| The DM switches locale offline                           | Only the locale whose pages were cached is available; the other shows the offline page.                                               |
| The DM switches game system or campaign offline          | Same rule: cached pages open, uncached ones show the offline page. The campaign cookie is not changed offline.                        |
| Connection is present but very slow                      | Network-first waits up to a short timeout (§9 Q3), then falls back to the cached copy and shows the band.                             |
| A record with a very large map image                     | Kept like any other image, and counted against the budget.                                                                            |
| Dev server (`pnpm dev`)                                  | No service worker. Offline behaviour exists only in a production build, which is what the tests run against.                          |

## 6. Data model changes

None. No Prisma schema change and no migration: everything this spec stores lives in the browser (Cache Storage, and IndexedDB or Cache Storage metadata for which adventures are prepared and when).

## 7. Metadata changes

None. No `PageMeta` is added or changed. The "available offline" action belongs to the adventure page's own UI (`app/ui/campaigns/`), and the pages it collects are read from the adventure's existing relations and links, not from new fields.

## 8. Acceptance criteria

- [ ] The production build serves a valid web app manifest with both locales' names, the parchment theme colour and a maskable icon; Lighthouse's installability checks pass on the dashboard.
- [ ] A Playwright test, against `next start`, opens a dashboard page, goes offline (`context.setOffline(true)`), reloads, and sees the same page with the offline band.
- [ ] Offline, an uncached page shows the app's offline page, not the browser's error.
- [ ] "Available offline" on an adventure, then offline: the adventure, one of its scenes' NPCs, an anchored place and its map image all open.
- [ ] Offline, every write control on a cached form page is disabled and a submit attempt sends no request.
- [ ] Signing out empties the caches: offline after sign-out, a previously cached DM page is not served.
- [ ] A player account never receives a cached page that was fetched by a DM account on the same browser profile.
- [ ] The "available offline" action is not rendered for a player, and the endpoint or action behind it, if any, refuses a player (`requireDm()`).
- [ ] Online, a page edited on another device shows the new content on the next navigation (network-first holds).
- [ ] SPEC-034's Lighthouse budgets still pass with the service worker registered.
- [ ] Every new string is in both `messages/it.json` and `messages/en.json`.
- [ ] Coverage has not dropped.

## 9. Open questions for the DM

_Recommendations are mine; each needs the DM's answer before Status becomes Agreed. The implementation plan below follows the recommendations._

1. **Where will the app run when you play?** A service worker only registers on HTTPS or on `localhost`. If the app stays on your own computer and a tablet reaches it over the home or club LAN by IP, offline is impossible without a certificate. _Recommendation:_ treat SPEC-012 (the OVH VPS with HTTPS) as the prerequisite, and keep this spec Agreed-but-waiting until it ships; the work could start earlier, tested on `localhost`, if you want it ready for the day the app goes live.
2. **Prepared adventures, cache-as-you-browse, or both?** _Recommendation:_ both. Browsing alone fails exactly when it matters (the page the party needs is one you did not open); preparing alone loses the page you were reading when the wifi dropped.
3. **Network-first or stale-while-revalidate?** Stale-while-revalidate is faster but shows an old copy while online, which for a setting you edit between sessions means reading yesterday's text. _Recommendation:_ network-first with a short timeout (about 3 s) before falling back to the cache.
4. **How long does a cached page last, and how much space?** _Recommendation:_ browsed pages 14 days, prepared adventures until removed or re-prepared; ask the browser for persistent storage when the first adventure is prepared.
5. **Search offline?** _Recommendation:_ not in this spec. If it is missed in practice, a later spec can index the names of cached records only.
6. **Players offline?** _Recommendation:_ players get cache-as-you-browse only, no "prepare". Their table use is reading the handouts the DM revealed, which they will have opened anyway.
7. **An install button of the app's own?** _Recommendation:_ no — rely on the browser's prompt and its menu, and document "Aggiungi a schermata Home" in the README.
8. **Which unit to prepare: an adventure, a whole campaign, or both?** _Recommendation:_ an adventure — a campaign can be twenty adventures with every map in the world tree, and what you take to one session is one adventure.

## 10. Implementation plan (provisional)

_To be confirmed once §9 is answered. Each task is one PR (`docs/AGENT_WORKFLOW.md`)._

**Files touched, in order**

| #   | File                                                | Change                                                                                                                                                                                                        |
| --- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `docs/adr/0027-service-worker-and-offline-cache.md` | The ADR: tooling (Serwist, or a hand-written worker; whether it works with Turbopack builds), strategy per request kind (HTML documents, RSC payloads, static chunks, images), account isolation, update flow |
| 2   | `app/manifest.ts`, icons under `public/`            | The web app manifest and icons                                                                                                                                                                                |
| 3   | the service worker and its registration             | Cache-as-you-browse, offline page, sign-out purge                                                                                                                                                             |
| 4   | an offline-status provider in the dashboard layout  | The offline band and the disabled write controls                                                                                                                                                              |
| 5   | `app/ui/campaigns/` (adventure page)                | "Available offline" and the set it collects                                                                                                                                                                   |
| 6   | `e2e/offline.spec.ts`, `playwright.config.ts`       | Offline tests against a production server                                                                                                                                                                     |

**Risks**

- **App Router navigation is not plain HTML.** A client-side navigation fetches an RSC payload (`RSC: 1` header, `?_rsc=` query), not the document. The worker must cache and serve both, keyed so they never mix, or offline navigation works on reload and fails on click. This is the first thing the ADR has to settle and the first thing T3's tests must prove.
- **Tooling and Turbopack.** Next 16 builds with Turbopack; the best-known worker toolchain historically hooked into webpack. The ADR checks what works with this repo's build before choosing, and a hand-written worker stays on the table.
- **Cache and auth disagree.** A cached page outlives the session that fetched it (§5 Security 4). Sign-out purge and per-account keys are what keep that safe; both need tests that fail without them.
- **Stale service workers are sticky.** A broken worker can keep serving old pages after a fix. The ADR records a kill switch (a worker version that unregisters itself) before the first one ships.
- **Lighthouse and E2E in CI.** Registering a worker changes what the Lighthouse job measures, and the E2E shards run `next start` (ADR-0025), where a worker would now be active in every spec. The worker may need to be disabled by an env flag for the existing specs and enabled only for `offline.spec.ts`.

## 11. Task breakdown (provisional)

- [ ] **T1** — ADR-0027 for the service worker and the caching strategy, with a spike that proves the RSC-payload case on `next start`. _(test: the spike's own Playwright check, kept as the first case of `e2e/offline.spec.ts`)_
- [ ] **T2** — Manifest and icons; the app is installable. _(test: manifest route unit test; Lighthouse installability)_
- [ ] **T3** — The service worker: network-first with timeout, cache-as-you-browse, the offline page, per-account keys and sign-out purge. _(test: reload-offline, uncached-page, sign-out and account-switch E2E cases)_
- [ ] **T4** — The offline band and disabled write controls. _(test: component tests with a mocked `navigator.onLine`; E2E that a submit sends no request)_
- [ ] **T5** — "Available offline" on an adventure: collecting the set, progress, the saved mark, refresh and remove. _(test: unit test of the link collection; E2E of the offline adventure)_
- [ ] **T6** — The update prompt, the storage budget and eviction, docs (README install note, `docs/ARCHITECTURE.md`), and the close. _(test: eviction unit test)_

## 12. Outcome

_Fill in at close._
