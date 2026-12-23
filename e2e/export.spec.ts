import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test, expect, type Locator, type Page } from "@playwright/test";
import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from "fflate";

import messages from "@/messages/it.json";
import { portraitPng } from "./helpers/portraitPng";
import {
  chooseRowAction,
  ROW_ACTION,
  rowExportItem,
} from "./helpers/rowActions";

/**
 * SPEC-033 T1: one record's and one list's Markdown export, downloaded from
 * the admin list as the DM would. End to end on purpose: the route writes
 * its labels with `getTranslations({ locale })` outside any page, which is
 * exactly what the unit tests mock. The unauthenticated refusal is in
 * auth.spec.ts, which runs without a session (see validation.spec.ts on why
 * an "anonymous" request context here would not be anonymous).
 */
const ADMIN_NPC = "/dashboard/dnd5e/admin/npc";
const uniqueName = () => `E2E Esporta ${Date.now()}`;

/** See spells-crud.spec.ts: a new record is not on page 1 of a real library. */
const gotoNpc = async (page: Page, name: string) => {
  await page.goto(`${ADMIN_NPC}?query=${encodeURIComponent(name)}`);
  await page.waitForLoadState("networkidle");
};

const download = async (page: Page, link: Locator) => {
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    link.click(),
  ]);
  return {
    fileName: file.suggestedFilename(),
    text: await readFile(await file.path(), "utf8"),
  };
};

test.describe("Markdown export (SPEC-033 T1)", () => {
  test("the DM downloads an NPC, then the list it is in", async ({ page }) => {
    const name = uniqueName();

    await page.goto(ADMIN_NPC);
    await page
      .getByRole("link", { name: messages.npc.page.newItemButton })
      .click();
    await expect(
      page.getByRole("heading", { name: messages.npc.form.createTitle })
    ).toBeVisible();
    await page.getByLabel(messages.common.fields.name.label).fill(name);
    await page
      .getByRole("textbox", { name: messages.common.fields.description.label })
      .click();
    await page.keyboard.type("Guards the north gate.");
    await page
      .getByRole("button", { name: messages.npc.form.createButton })
      .click();
    await page.waitForURL(`**${ADMIN_NPC}`);

    // --- One record ---------------------------------------------------------
    await gotoNpc(page, name);
    const record = await download(
      page,
      // The row menu's entry (SPEC-037 §5.6), still a download link.
      await rowExportItem(page, page.getByRole("row").filter({ hasText: name }))
    );

    expect(record.fileName).toBe(`${name.toLowerCase().replace(/ /g, "-")}.md`);
    expect(record.text.startsWith(`# ${name}\n`)).toBe(true);
    // Labels and option values in the DM's language, not message keys.
    expect(record.text).toContain(
      `**${messages.common.fields.description.label}**\n\nGuards the north gate.`
    );
    expect(record.text).toContain(
      `- **${messages.npc.fields.alignment.label}:** `
    );
    expect(record.text).not.toMatch(/\bnpc\.fields\./);

    // --- The list, under its filter ----------------------------------------
    const list = await download(
      page,
      page.getByRole("link", { name: messages.common.table.exportList })
    );

    expect(list.fileName).toBe("npc.md");
    // The search matches this NPC alone, so the list is this one record.
    expect(list.text).toBe(record.text);

    // --- Clean up ------------------------------------------------------------
    await chooseRowAction(
      page,
      page.getByRole("row").filter({ hasText: name }),
      ROW_ACTION.delete
    );
    await page
      .getByRole("dialog")
      .getByRole("button", { name: messages.common.form.delete })
      .click();
    await expect(page.getByRole("row").filter({ hasText: name })).toHaveCount(
      0
    );
  });
});

test.describe("Setting archive (SPEC-033 T3)", () => {
  test("the DM downloads the whole setting as a zip from the overview", async ({
    page,
  }) => {
    await page.goto("/dashboard/dnd5e");
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("link", { name: messages.common.export.setting }).click(),
    ]);
    expect(file.suggestedFilename()).toMatch(
      /^setting-\d{4}-\d{2}-\d{2}\.zip$/
    );

    const files = unzipSync(new Uint8Array(await readFile(await file.path())));
    const manifest = JSON.parse(strFromU8(files["manifest.json"]!)) as {
      formatVersion: number;
      counts: Record<string, number>;
    };
    expect(manifest.formatVersion).toBe(1);

    // Every count matches its data file, and the seed's world is in it.
    for (const [domain, count] of Object.entries(manifest.counts)) {
      const data = JSON.parse(strFromU8(files[`data/${domain}.json`]!)) as {
        records: unknown[];
      };
      expect(data.records, domain).toHaveLength(count);
    }
    expect(manifest.counts.npc).toBeGreaterThan(0);
    expect(manifest.counts.places).toBeGreaterThan(0);

    // The Markdown is written in the DM's language, not in message keys.
    const index = strFromU8(files["markdown/index.md"]!);
    expect(index).toContain(`# ${messages.common.export.indexTitle}`);
    expect(index).toContain(`## ${messages.npc.page.title}`);
    expect(index).not.toMatch(/\bnpc\.page\./);

    // No campaign material, user or reveal (§3).
    for (const name of Object.keys(files)) {
      expect(name).not.toMatch(/campaign|adventure|scene|user/i);
    }
  });
});

type Row = Record<string, unknown> & { id: number };
type Archive = Record<string, Uint8Array>;

const downloadSetting = async (page: Page): Promise<Archive> => {
  await page.goto("/dashboard/dnd5e");
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: messages.common.export.setting }).click(),
  ]);
  return unzipSync(new Uint8Array(await readFile(await file.path())));
};

const rowsOf = (archive: Archive, domain: string) =>
  (JSON.parse(strFromU8(archive[`data/${domain}.json`]!)) as { records: Row[] })
    .records;

const deleteRow = async (page: Page, path: string, name: string) => {
  await page.goto(`${path}?query=${encodeURIComponent(name)}`);
  await page.waitForLoadState("networkidle");
  const row = page.getByRole("row").filter({ hasText: name });
  await chooseRowAction(page, row, ROW_ACTION.delete);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: messages.common.form.delete })
    .click();
  await expect(row).toHaveCount(0);
};

test.describe("Setting import (SPEC-033 T6)", () => {
  test("an exported faction and NPC import with new ids and come back out the same", async ({
    page,
  }) => {
    const stamp = Date.now();
    const factionName = `E2E Importa fazione ${stamp}`;
    const npcName = `E2E Importa ${stamp}`;

    // --- Export, then cut the archive down to one faction and one NPC -------
    // The whole setting would import a second copy of every seeded record,
    // which later specs, finding each name twice, would trip over.
    const exported = await downloadSetting(page);
    const manifest = JSON.parse(strFromU8(exported["manifest.json"]!)) as {
      counts: Record<string, number>;
      missingImages: string[];
    };
    const faction: Row = {
      ...rowsOf(exported, "factions")[0]!,
      name: factionName,
      imageId: null,
    };
    const npc: Row = {
      ...rowsOf(exported, "npc")[0]!,
      name: npcName,
      faction: faction.id,
      imageId: 900,
      zoneId: null,
      poiId: null,
      description: `<p>Della <a data-record-domain="factions" data-record-id="${faction.id}">fazione</a>.</p>`,
    };
    const portrait = await portraitPng();
    const files: Zippable = {
      "images/records/portrait.png": new Uint8Array(portrait.buffer),
    };
    for (const domain of Object.keys(manifest.counts)) {
      const records =
        domain === "factions" ? [faction] : domain === "npc" ? [npc] : [];
      manifest.counts[domain] = records.length;
      files[`data/${domain}.json`] = strToU8(
        JSON.stringify({ domain, records })
      );
    }
    files["data/images.json"] = strToU8(
      JSON.stringify({
        domain: "images",
        records: [
          {
            id: 900,
            file: "images/records/portrait.png",
            mimeType: "image/png",
            width: 64,
            height: 48,
          },
        ],
      })
    );
    manifest.missingImages = [];
    files["manifest.json"] = strToU8(JSON.stringify(manifest));

    // A real setting's size, past the 1 MB a Server Action takes and the
    // 10 MB the proxy buffers (TD-175). The import never reads the Markdown.
    files["markdown/padding.md"] = new Uint8Array(randomBytes(11_000_000));

    // --- Import: the summary first, then the write --------------------------
    await page
      .getByRole("link", { name: messages.common.import.action })
      .click();
    await page.getByLabel(messages.common.import.archive).setInputFiles({
      name: "ambientazione.zip",
      mimeType: "application/zip",
      buffer: Buffer.from(zipSync(files)),
    });
    const summary = page.getByTestId("import-summary");
    await expect(
      summary.getByRole("heading", {
        name: messages.common.import.summaryTitle,
      })
    ).toBeVisible();
    await expect(
      summary.getByRole("row").filter({ hasText: messages.factions.page.title })
    ).toContainText("1");
    await summary
      .getByRole("button", { name: messages.common.import.confirm })
      .click();
    await expect(
      summary.getByRole("heading", { name: messages.common.import.done })
    ).toBeVisible();

    // --- Export again: the same records, under new ids ----------------------
    const again = await downloadSetting(page);
    const newFaction = rowsOf(again, "factions").find(
      (r) => r.name === factionName
    )!;
    const newNpc = rowsOf(again, "npc").find((r) => r.name === npcName)!;
    expect(newFaction.id).not.toBe(faction.id);
    expect(newNpc.faction).toBe(newFaction.id);
    expect(newNpc.description).toBe(
      `<p>Della <a data-record-domain="factions" data-record-id="${newFaction.id}">fazione</a>.</p>`
    );
    const strip = ({
      id: _id,
      imageId: _image,
      faction: _f,
      description: _d,
      ...rest
    }: Row) => rest;
    expect(strip(newNpc)).toEqual(strip(npc));
    expect(strip(newFaction)).toEqual(strip(faction));

    // The portrait went through the upload pipeline: re-encoded, new key.
    const image = rowsOf(again, "images").find((r) => r.id === newNpc.imageId)!;
    expect(image.mimeType).toBe("image/webp");
    expect(again[image.file as string]).toBeDefined();

    // --- Clean up ------------------------------------------------------------
    await deleteRow(page, ADMIN_NPC, npcName);
    await deleteRow(page, "/dashboard/dnd5e/admin/factions", factionName);
  });
});
