import { test, expect, type Page } from "@playwright/test";

import messages from "@/messages/it.json";

import { ensureCampaignPath } from "./helpers/ensureCampaign";
import { chooseRowAction, ROW_ACTION } from "./helpers/rowActions";
import { selectByKeyboard } from "./helpers/selectByKeyboard";

const t = messages.sessionNote;

/**
 * SPEC-039 T4: "Citato nelle sessioni". A diary entry links an NPC this spec
 * creates itself (the seed's names are the DM's content, not a fixture);
 * the NPC's row then lists the entry, and its link opens the entry on the
 * campaign's "Note" tab, open. Once the entry is deleted the block is gone.
 */
const stamp = Date.now();
const npcName = `E2E PNG Citato ${stamp}`;
const title = `Incontro al faro ${stamp}`;
const LINKED_WORD = "Mira";

const npcRow = (page: Page) =>
  page.getByTestId("library-row").filter({
    has: page.getByRole("heading", { name: npcName }),
  });

const openNpcRow = async (page: Page) => {
  await page.goto(`/dashboard/dnd5e/npc?query=${encodeURIComponent(npcName)}`);
  await page.waitForLoadState("networkidle");
  await npcRow(page).getByRole("button", { name: npcName }).click();
};

test("a record lists the diary entries that link to it", async ({ page }) => {
  // Four pages and two forms: past the default budget on a cold dev server.
  test.slow();
  try {
    // --- Fixture: the NPC the entry will link to ----------------------------
    await page.goto("/dashboard/dnd5e/admin/npc/new");
    await page.waitForLoadState("networkidle");
    await page
      .getByLabel(messages.common.fields.name.label, { exact: true })
      .fill(npcName);
    await page
      .getByRole("button", { name: messages.npc.form.createButton })
      .click();
    await page.waitForURL("**/dashboard/dnd5e/admin/npc");

    // --- A diary entry whose body links the NPC ----------------------------
    const campaign = await ensureCampaignPath(page);
    await page.goto(`${campaign}?tab=notes`);
    await page.waitForLoadState("networkidle");

    const diary = page.getByTestId("session-notes");
    await diary.getByRole("button", { name: t.list.addButton }).click();
    const form = diary.getByTestId("session-note-form");
    await form.getByLabel(t.fields.playedOn.label).fill("2026-12-12");
    await form.getByRole("textbox", { name: t.fields.title.label }).fill(title);
    await form.getByRole("textbox", { name: t.fields.body.label }).click();
    await page.keyboard.type(`Il patto con ${LINKED_WORD}`);
    await selectByKeyboard(
      page,
      "End",
      "Shift+ArrowLeft",
      LINKED_WORD.length,
      LINKED_WORD
    );
    await page
      .getByRole("button", { name: messages.common.richText.link })
      .click();
    const linkPicker = page.getByRole("dialog", {
      name: messages.common.richText.linkPicker.title,
    });
    const pickerSearch = linkPicker.getByLabel(
      messages.common.richText.linkPicker.searchLabel
    );
    await expect(pickerSearch).toBeVisible();
    await pickerSearch.fill(npcName);
    await linkPicker.getByRole("button", { name: npcName }).click();
    await expect(linkPicker).toHaveCount(0);
    await form.getByRole("button", { name: t.form.createButton }).click();
    await expect(form).toHaveCount(0);

    // --- The NPC's row lists it, and the link opens the entry --------------
    await openNpcRow(page);
    const mentions = npcRow(page).getByTestId("session-mentions");
    await expect(
      mentions.getByRole("heading", { name: t.mentions.title })
    ).toBeVisible();
    await mentions.getByRole("link", { name: title }).click();
    await page.waitForURL(/\?tab=notes&note=\d+#session-note-\d+$/);

    const entry = page
      .getByTestId("session-note")
      .filter({ has: page.getByRole("heading", { name: title }) });
    // Shown open: its whole body, with the "Chiudi" toggle.
    await expect(
      entry.getByRole("button", { name: t.list.close })
    ).toBeVisible();
    await expect(entry.getByRole("link", { name: LINKED_WORD })).toBeVisible();

    // --- Deleted, the entry is no longer listed ----------------------------
    await page.waitForLoadState("networkidle");
    await entry
      .getByRole("button", { name: messages.common.form.delete })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: messages.common.form.delete })
      .click();
    await expect(entry).toHaveCount(0);

    await openNpcRow(page);
    await expect(npcRow(page).getByText(npcName).first()).toBeVisible();
    await expect(npcRow(page).getByTestId("session-mentions")).toHaveCount(0);
  } finally {
    // --- Cleanup: the NPC (the entry is deleted above, or left to the
    // shared campaign if the test failed before that) ----------------------
    await page.goto(
      `/dashboard/dnd5e/admin/npc?query=${encodeURIComponent(npcName)}`
    );
    await page.waitForLoadState("networkidle");
    const row = page.getByRole("row").filter({ hasText: npcName });
    if ((await row.count()) > 0) {
      await chooseRowAction(page, row, ROW_ACTION.delete);
      await page
        .getByRole("dialog")
        .getByRole("button", { name: messages.common.form.delete })
        .click();
      await expect(row).toHaveCount(0);
    }
  }
});
