# SPEC-045: View as the players — the DM sees what a campaign sees

- **Status:** Shipped 2026-12-23 — agreed the same day (#588); T1 and T2 in #589 and #590, T3 in the PR that closes this spec
- **Date:** 2026-12-23
- **Phase:** 5
- **Related:** [SPEC-022](./022-accounts-roles-and-party-visibility.md) (roles, reveals and the player's reads; this preview is its recorded non-goal, "cheap to add later") · [ADR-0020](../adr/0020-roles-in-the-session-and-four-guards.md) (the four guards) · [SPEC-032](./032-several-campaigns-in-one-system.md) (several campaigns, archiving) · [SPEC-037](./037-navigation-and-page-structure.md) (the header) · [SPEC-039](./039-session-and-campaign-notes.md) §5.4 (the player's diary) · TD-172 (a Server Action's POST and the 403 page)

---

## 1. Problem

The DM reveals places, NPCs, deities, magic items and factions to a campaign one at a time, and cannot see the result. A place stays hidden while any place above it is hidden, a link in a description turns into plain text when its target is hidden, and a diary entry has a switch of its own. Whether the players see what the DM meant them to see is the sum of all of these.

Today the only way to check is to sign out and sign in with a player's account, which means knowing a player's password or keeping a fake player in the campaign. So in practice nobody checks, and a mistake is found by the players: a secret shown too early, or a session that starts with an empty map.

## 2. Goal

From a campaign's page, the DM opens the app exactly as that campaign's players see it, and returns to their own view with one click.

## 3. Non-goals

- **Not signing in as a person.** The preview shows a campaign, not a player's account: reveals are per campaign (SPEC-022 §3), so every player of a campaign sees the same thing.
- **No editing from the preview.** No reveal switches, no "hidden" markers, no list of what is missing. The preview shows what the players see and nothing else; anything added to it would make it a different page from theirs.
- **No comparison** between two campaigns, or between the DM's view and the players'.
- **No preview from a single record** ("show me this NPC as the players see it"). The entry point is the campaign.
- **No change to what players see**, to reveals, or to who may do what.
- **No preview of an archived campaign.** Its players cannot read it either (SPEC-032).

## 4. User stories

- As a DM, I want to open the map as my players see it, so that I know what I have revealed before the session starts.
- As a DM, I want to check that a secret NPC does not appear in the lists, the search or a place's popover, so that I do not spoil it.
- As a DM, I want it to be always obvious that I am in the preview, so that I do not think my own records have disappeared.

## 5. Behaviour

**Main flow**

1. An active campaign's page has a new action, **"Vedi come i giocatori"** ("View as the players"), beside "Copia campagna" and "Archivia". It is there even when the campaign has no players yet: checking before inviting them is the point.
2. It opens the overview, under the campaign's system, as a player of that campaign sees it: the player's navigation, counts, lists, map, search and diary, with no editing controls, no pins and no quick-reference panel.
3. A bar above the header stays on every page of the preview, on every width: **"Stai vedendo l'app come i giocatori di «{campaign}»"** and a button, **"Esci dall'anteprima"**. The bar is the only thing on the page that a player would not have.
4. The DM browses freely. Every page and image answers as it would for a player.
5. "Esci dall'anteprima" returns to the campaign's page with the DM's own view.

**The rule behind it.** The preview may only ever _narrow_ what the DM sees. It is a preference of the browser, read only for an account that is a DM. For a player it means nothing, whatever its value, so it can never widen a player's view.

**The preview belongs to the browser, not to the tab.** Another tab open on the app enters the preview at its next page. A form left open there still saves, because the account is still the DM's and a preview must not cost the DM their unsaved text.

**Edge cases**

| Situation                                                                     | Expected behaviour                                                                                                       |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Nothing is revealed to the campaign                                           | The player's own empty states: no records, and the map's "nothing revealed yet" message.                                 |
| The DM opens a DM-only page during the preview (bookmark, typed URL, old tab) | The players' 403 page, with "Esci dall'anteprima" on it (§9). After leaving, that same page opens.                       |
| The DM opens a hidden record's or place's link                                | What a player gets: a 404 for a place, no result in a list.                                                              |
| The DM opens a page of the other game system                                  | What a player of this campaign gets: the overview redirects to the campaign's system, any other page is a 404.           |
| The campaign is archived or deleted during the preview                        | The preview ends: the next page is the DM's own view, without the bar.                                                   |
| The preview's value is malformed, or names a campaign that does not exist     | Ignored: the DM's own view.                                                                                              |
| The DM signs out during the preview                                           | The preview ends with the session. The next account to sign in on that browser starts in its own view.                   |
| The browser is closed                                                         | The preview ends (a session cookie), though a browser that restores its last session may keep it. The bar still says so. |
| A DM demoted to player during the preview                                     | From the next request they are a player: the preview is ignored, and they see their own campaigns only.                  |
| Browser "back" after leaving the preview                                      | The DM's own view of that page, not a kept copy of the preview.                                                          |

## 6. Data model changes

None. The preview is a cookie; nothing is stored in the database and there is no migration.

## 7. Metadata changes

None. No field is added. The copy (the action, the bar, the exit button) goes in both catalogues.

## 8. Acceptance criteria

- [x] From an active campaign's page, "Vedi come i giocatori" opens the overview under that campaign's system, with the bar naming the campaign — `e2e/campaign-preview.spec.ts`
- [x] In the preview, each of SPEC-022's read paths R1–R13 gives the DM what it gives a player of that campaign. In particular a hidden NPC is absent from the list, the counts, the search and its place's popover, and a revealed one is present — the reads: SPEC-022's own tests for R1–R13, run on the player viewer that `getViewer.test.ts` pins for a preview; the match with a real player: `e2e/campaign-preview-parity.spec.ts` (§11 says which paths it feeds with records)
- [x] `npc.motivations` and `npc.secrets` are absent from the response in the preview — `campaign-preview-parity.spec.ts`
- [x] The diary shows only the entries shared with the players — `campaign-preview-parity.spec.ts`
- [x] A map image and a record image of something hidden answer 404 in the preview — `campaign-preview-parity.spec.ts`
- [x] No editing control, pin or quick-reference panel is drawn in the preview — `campaign-preview-parity.spec.ts`: without the bar, each page has the same controls as the player's
- [x] Every page the DM's own account may open, and a player may not, answers with the 403 page in the preview, with no data of the page in the response. That page offers the exit — `proxy.test.ts`: whatever `PLAYER_PAGES` does not list; `campaign-preview.spec.ts`
- [x] The bar is on every dashboard page of the preview, on a phone too, is reachable by keyboard and passes axe — `campaign-preview.spec.ts`
- [x] Leaving the preview returns to the campaign's page and restores every DM control. "Back" does not bring the preview's content back — `campaign-preview.spec.ts`
- [x] A preview cookie on a **player's** request changes nothing, whichever campaign it names: tested for a campaign they are in and one they are not in — `getViewer.test.ts`, `proxy.test.ts`
- [x] A preview of an archived, deleted or malformed campaign id is ignored — `getViewer.test.ts`, `previewCampaign.test.ts`
- [x] Signing out ends the preview — `campaign-preview.spec.ts`
- [x] A Server Action posted by the DM from a page opened before the preview still runs — `proxy.test.ts`, `campaign-preview.spec.ts`
- [x] Every new mutation rejects an unauthenticated request, and starting the preview rejects a player — `campaignPreviewActions.test.ts`
- [x] Every new mutation rejects invalid input — `campaignPreviewActions.test.ts`
- [x] Coverage has not dropped — CI's `test-report` thresholds

## 9. Implementation plan

**Where the change goes.** Every read path a player may reach already asks one function, `getViewer()`, directly or through `getVisibilityScope()` (checked 2026-12-23: outside the guards and the proxy, no page or read decides on `session.user.role` itself). So the preview is one more answer from `getViewer()`, and no list, card or query learns about it.

- **The viewer.** For a DM with a valid preview cookie, `getViewer()` returns the player shape: that campaign as its only campaign, plus a `preview: true` marker that only the bar and the exit read. The cookie is read only after the account is known to be a DM. The campaign is looked up among active ones on every request.
- **The guards keep judging the account.** `requireDm()`, `requireApiDm()` and `requireDmPage()` do not change: the account is a DM's, and a preview is not a demotion. That is what lets a form open in another tab save.
- **The proxy** decides which pages a player may open before anything renders (ADR-0020), so it has to know about the preview. For a DM in a preview, a page request goes through the player's checks (`isPlayerPath`, and the redirect from another system's overview). A POST does not: it is a Server Action of an account that really is the DM's.
- **Two Server Actions**, `startCampaignPreview` and `endCampaignPreview`, set and clear the cookie (`httpOnly`, `sameSite: lax`, no `maxAge`, so it is a session cookie). Starting calls `requireDm()` and validates the campaign id. Ending needs only a session, since clearing the cookie of one's own browser grants nothing beyond the account's role.
- **One helper** resolves the cookie to an active campaign, for `getViewer()` and the proxy alike, so the two cannot disagree on whether a preview is on.

**Alternatives rejected**

- **A real session as one of the players.** It needs a player in the campaign, makes the DM's session a player's until they sign in again, and puts impersonation in the auth layer for something that is only a read filter.
- **A `?as=` parameter or a `/preview` URL.** It would be per tab, which is nicer, but every link in the app would have to carry it, and a link that forgot it would drop silently back to the DM's view.
- **Refusing every write during a preview.** It would match a player more closely, but it would throw away what the DM was typing in another tab.

**Files touched, in order**

| #   | File                                                                       | Change                                                                 |
| --- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 1   | `docs/adr/0020-…md`                                                        | Dated note: a DM's viewer may be narrower than the account             |
| 2   | `app/lib/auth/` (cookie name, preview lookup, `Viewer.ts`, `getViewer.ts`) | The preview viewer                                                     |
| 3   | `app/lib/auth/` (`startCampaignPreview`, `endCampaignPreview`)             | The two actions                                                        |
| 4   | `proxy.ts`                                                                 | Page requests of a DM in a preview pass the player's checks            |
| 5   | `app/features/app-shell/` (the bar), `[system]/layout.tsx`                 | The bar above the header                                               |
| 6   | `app/[locale]/forbidden.tsx`, `SignOutButton.tsx`                          | The exit on the 403 page; signing out clears the cookie                |
| 7   | `app/features/campaigns/CampaignActions.tsx`                               | The entry point                                                        |
| 8   | `messages/{it,en}.json`                                                    | The copy                                                               |
| 9   | `e2e/`                                                                     | The DM's preview against a real player's view of the same campaign     |
| 10  | `docs/`                                                                    | ROADMAP, ARCHITECTURE (the viewer rule), PROJECT_STATE, the spec's §11 |

**Risks**

- **A preview that is wrong is worse than none**, because the DM would trust it. The acceptance criteria therefore compare it with a real player's reads, instead of asserting it on its own.
- **The preview cannot show a mistake in the guards.** If a player's page ever called a DM-only action, a player would be refused and the DM in a preview would not. The player E2E specs stay the check for that.
- **The proxy reads the campaign once more** on a previewing DM's page requests. It is one lookup by primary key, and none at all without the cookie.
- **Kept pages.** Next keeps visited pages in the browser. Setting a cookie in a Server Action is expected to drop them; an E2E test checks it in both directions, since the leak would be a page of the DM's inside the preview, or the reverse.
- **Record images are cached by the browser for a year.** A hidden portrait the DM has already seen would still load from its address. No page of the preview gives that address, so nothing shows; the 404 criterion is checked on the server's answer.

**Questions for the DM, settled 2026-12-23**

1. **Is the campaign's page enough as the entry point?** **Yes**, as recommended: the DM approved the spec with this default and did not ask for another entry. The preview is always of one campaign, and that page is where the DM already manages its players. The alternative was an entry in the header's account menu, which would have to ask which campaign first.
2. **What happens on a DM-only page during the preview?** **The players' "access denied" page, with the button to leave** (the DM's choice). It shows exactly what a player who typed that address would get. The rejected alternative left the preview by itself and opened the page: quicker, but the DM could leave it without noticing.

## 10. Task breakdown

- [x] **T1** _(2026-12-23)_ — The preview viewer: the cookie, the lookup, `getViewer()`, the two actions, the proxy, and the note on ADR-0020. Nothing in the interface starts it yet. _(test: `getViewer` for a DM with a valid, archived, missing and malformed campaign, and for a player with the cookie set; both actions' refusals; the proxy sends a previewing DM's GET of a DM-only page to the 403 and lets a POST through)_
- [x] **T2** _(2026-12-23)_ — The interface: the action on the campaign page, the bar, the exit on the 403 page, sign-out clearing the cookie, both catalogues, stories. _(test: components and stories; E2E: start, bar on every page, exit, back)_ _Found on the way: an action that sets a cookie and returns re-renders the page it was posted from, so "back" from the preview showed the DM's campaign page. `startCampaignPreview` now redirects to the overview itself (§9, "Kept pages")._
- [x] **T3** _(2026-12-23)_ — The proof: an E2E that reads the same campaign as a real player and as a DM in the preview, and expects the same records on the lists, counts, search, map, popover and diary. Then close the spec and its docs. _(test: the E2E itself)_ _Done as `e2e/campaign-preview-parity.spec.ts`. The set-up it shares with the player specs moved to `e2e/helpers/` (`npcs`, `revealedMap`, `diary`, `campaignPreview`)._

## 11. Outcome

Shipped on 2026-12-23, the day it was agreed, in three PRs after the spec (#588):

- **T1 (#589) — the viewer.** The cookie, `previewCampaign`, the player-shaped viewer from `getViewer()`, the two actions, the proxy, and the note on ADR-0020.
- **T2 (#590) — the interface.** "Vedi come i giocatori" on the campaign's page, the bar, the exit on the 403 page, and sign-out clearing the cookie.
- **T3 — the proof.** `e2e/campaign-preview-parity.spec.ts` signs in a real player of a campaign and opens the DM's preview of it beside them. It opens every page of `PLAYER_PAGES` in both, takes the bar away, and expects the same status and the same accessible content: names, links, counts, controls. It does the same for the NPC list and the search narrowed to its own records, the map before and after the root is revealed, a place's popover, the map image and a hidden NPC's portrait. No hidden name, `motivations` or `secrets` may be in what the server sends to either. It found no difference.

Deviations and things left out:

- `startCampaignPreview` redirects to the overview itself instead of returning (T2, §10).
- The E2E fills the campaign with NPCs, landmarks and diary entries. Deities, magic items and factions are compared on whatever the database holds, and a link to a hidden record inside a text (R13) is not in it. Those paths rest on SPEC-022's unit tests, which run on the same viewer.
- An address with no page at all, such as `/dashboard/dnd5e/subclasses`, is Next's plain 404, without the header or the bar, for a player and in the preview alike.
