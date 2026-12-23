import { test, expect, type Browser, type Page } from "@playwright/test";

import { PLAYER_PAGES } from "@/app/lib/auth/playerPages";
import messages from "@/messages/it.json";

import {
  addPlayerToCampaign,
  createPlayerAccount,
  deleteAccountIfPresent,
  signIn,
  signedOutPage,
} from "./helpers/accounts";
import { previewBar, startPreview } from "./helpers/campaignPreview";
import { addDiaryEntry, deleteDiaryEntryIfPresent } from "./helpers/diary";
import { ensureCampaign, ensureCampaignPath } from "./helpers/ensureCampaign";
import { attachNpc, createNpc, deleteNpcIfPresent } from "./helpers/npcs";
import { portraitPng } from "./helpers/portraitPng";
import {
  addLandmark,
  deleteLandmark,
  openMap,
  openPopover,
  revealLandmark,
  revealRoot,
} from "./helpers/revealedMap";

const npcFields = messages.npc.fields;

/** A second browser signed in as the DM, so `page` stays out of the preview. */
async function secondDmPage(browser: Browser) {
  const { baseURL } = test.info().project.use;
  const context = await browser.newContext({
    storageState: "e2e/.auth/user.json",
    ...(baseURL !== undefined && { baseURL }),
  });
  return context.newPage();
}

/** Opens a dashboard page; returns its status and what the server sent. */
async function open(page: Page, path: string) {
  const response = await page.goto(`/dashboard/dnd5e${path}`);
  if (!response) throw new Error(`No response for ${path}`);
  const sent = { status: response.status(), html: await response.text() };
  await page.waitForLoadState("networkidle");
  return sent;
}

/**
 * Opens the same page as the player and in the DM's preview, and expects the
 * same status and the same content: names, links, headings, counts, controls.
 * The bar is the one thing the preview adds (SPEC-045 §5), so it is taken
 * away before the two are compared. Returns both answers, player first.
 */
async function expectSamePage(player: Page, preview: Page, path: string) {
  const [asPlayer, inPreview] = await Promise.all([
    open(player, path),
    open(preview, path),
  ]);
  expect(inPreview.status, `status of "${path}"`).toBe(asPlayer.status);
  // Only an address with no page at all, such as `/subclasses`, is a 404
  // without the dashboard around it, and so without the bar.
  if (asPlayer.status === 200) await expect(previewBar(preview)).toBeVisible();
  for (const bar of await previewBar(preview).all()) {
    await bar.evaluate((element) => element.remove());
  }
  await expect(async () => {
    expect(
      await preview.locator("body").ariaSnapshot(),
      `content of "${path}"`
    ).toBe(await player.locator("body").ariaSnapshot());
  }).toPass({ timeout: 10_000 });
  return [asPlayer, inPreview] as const;
}

/**
 * SPEC-045 T3: the preview is worth trusting only if it is what a player
 * gets. So nothing here says what the preview should show: every page is read
 * by a real player of the campaign too, and the two must agree. The few
 * absolute checks make sure that they do not agree on an empty page, or on
 * a leak.
 */
test("the DM's preview shows what a real player of the campaign sees", async ({
  page,
  browser,
}) => {
  // Some forty page loads, after a dozen records made through their forms.
  test.setTimeout(240_000);
  const stamp = Date.now();
  const query = `?query=${stamp}`;
  const account = {
    name: `E2E Parity Player ${stamp}`,
    email: `e2e-parity-${stamp}@example.test`,
    password: "parity secret",
  };
  const place = `E2E parity place ${stamp}`;
  const hiddenPlace = `E2E parity unseen place ${stamp}`;
  const npc = `E2E parity NPC ${stamp}`;
  const wanderer = `E2E parity wanderer ${stamp}`;
  const hiddenNpc = `E2E parity unseen NPC ${stamp}`;
  const entry = `E2E parity entry ${stamp}`;
  const hiddenEntry = `E2E parity unseen entry ${stamp}`;
  const motivation = `parity motivation ${stamp}`;
  const secret = `parity secret ${stamp}`;
  const hiddenTexts = [hiddenPlace, hiddenNpc, hiddenEntry, motivation, secret];

  const campaign = await ensureCampaign(page);
  const campaignPath = await ensureCampaignPath(page);
  await createPlayerAccount(page, account);
  await addPlayerToCampaign(page, account.name);

  const player = await signedOutPage(browser);
  const preview = await secondDmPage(browser);
  try {
    await createNpc(page, npc, campaign, async () => {
      for (const [label, text] of [
        [npcFields.motivations.label, motivation],
        [npcFields.secrets.label, secret],
      ] as const) {
        await page.getByRole("textbox", { name: label }).click();
        await page.keyboard.type(text);
      }
    });
    await createNpc(page, wanderer, campaign);
    let portrait = "";
    await createNpc(page, hiddenNpc, null, async () => {
      const { image } = messages.common.fields;
      await page
        .getByLabel(image.label, { exact: true })
        .setInputFiles(await portraitPng());
      const src = await page
        .getByRole("img", { name: image.previewAlt })
        .getAttribute("src");
      portrait = src ?? "";
    });
    expect(portrait).toMatch(/^\/api\/record-images\//);

    // The revealed NPC and the hidden one are at the revealed place; the
    // wanderer, revealed, is at the hidden one.
    await openMap(page);
    const mapImage =
      (await page
        .locator("img.leaflet-image-layer")
        .first()
        .getAttribute("src")) ?? "";
    expect(mapImage).toMatch(/^\/api\/maps\/.+\/image$/);
    await addLandmark(page, place, { x: 420, y: 260 });
    await addLandmark(page, hiddenPlace, { x: 520, y: 320 });
    await revealLandmark(page, place, campaign);
    for (const [title, names] of [
      [place, [npc, hiddenNpc]],
      [hiddenPlace, [wanderer]],
    ] as const) {
      await openMap(page);
      const popover = await openPopover(page, title);
      for (const name of names) await attachNpc(page, popover, name);
    }

    await addDiaryEntry(page, campaignPath, {
      title: entry,
      body: "La compagnia accetta il patto al molo.",
      shared: true,
    });
    await addDiaryEntry(page, campaignPath, {
      title: hiddenEntry,
      body: "Il faro era spento di proposito.",
      shared: false,
    });

    await signIn(player, account.email, account.password);
    await expect(player).toHaveURL(/\/dashboard\/dnd5e$/);
    await preview.goto(campaignPath);
    await preview.waitForLoadState("networkidle");
    await startPreview(preview);

    const imageStatuses = async (src: string) =>
      Promise.all(
        [page, player, preview].map(async (reader) =>
          (await reader.request.get(src)).status()
        )
      );

    // The root is revealed to nobody yet, so the revealed landmark under it
    // is still hidden, and so is the map's own image.
    await expectSamePage(player, preview, "/geography");
    await expect(
      preview.getByText(
        messages.geography.player.nothingRevealed.replace(
          "{campaign}",
          campaign
        )
      )
    ).toBeVisible();
    expect(await imageStatuses(mapImage)).toEqual([200, 404, 404]);
    // So the revealed NPC's card does not say where it is, either.
    for (const answer of await expectSamePage(
      player,
      preview,
      `/npc${query}`
    )) {
      expect(answer.html).toContain(npc);
      expect(answer.html).not.toContain(place);
    }

    await revealRoot(page, campaign, true);

    // Every page a player may open, then the pages narrowed to this test's
    // records. Pages of the other system are the same 404 for both.
    for (const path of [
      ...PLAYER_PAGES.map((path) => path ?? ""),
      `/npc${query}`,
      `/search${query}`,
      "/geography?place=999999999",
    ]) {
      for (const answer of await expectSamePage(player, preview, path)) {
        for (const text of hiddenTexts) {
          expect(answer.html, `"${path}" sends "${text}"`).not.toContain(text);
        }
      }
    }

    // The two agree on something, not on an empty page.
    expect((await open(preview, `/npc${query}`)).html).toContain(place);
    await expect(preview.getByText(npc, { exact: true })).toBeVisible();
    await expect(preview.getByText(wanderer, { exact: true })).toBeVisible();
    await open(preview, `/search${query}`);
    await expect(preview.getByText(npc, { exact: true })).toBeVisible();
    await open(preview, "/diary");
    await expect(preview.getByRole("heading", { name: entry })).toBeVisible();

    // The map's images, and the popover of the place where both NPCs are.
    expect(await imageStatuses(mapImage)).toEqual([200, 200, 200]);
    expect(await imageStatuses(portrait)).toEqual([200, 404, 404]);
    const popovers: string[] = [];
    for (const reader of [player, preview]) {
      await openMap(reader);
      await expect(
        reader.getByRole("button", { name: hiddenPlace, exact: true })
      ).toHaveCount(0);
      const popover = await openPopover(reader, place);
      await expect(popover.getByText(npc, { exact: true })).toBeVisible();
      await expect(popover.getByText(hiddenNpc)).toHaveCount(0);
      popovers.push(await popover.ariaSnapshot());
    }
    expect(popovers[1]).toBe(popovers[0]);
  } finally {
    await player.context().close();
    await preview.context().close();
    await revealRoot(page, campaign, false);
    // The NPCs first: a landmark with an NPC attached refuses to be deleted.
    for (const name of [npc, wanderer, hiddenNpc]) {
      await deleteNpcIfPresent(page, name);
    }
    await deleteLandmark(page, place);
    await deleteLandmark(page, hiddenPlace);
    await deleteDiaryEntryIfPresent(page, campaignPath, entry);
    await deleteDiaryEntryIfPresent(page, campaignPath, hiddenEntry);
    await deleteAccountIfPresent(page, account.name);
  }
});
