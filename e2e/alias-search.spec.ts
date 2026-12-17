import { test, expect, type Page } from "@playwright/test";

import messages from "@/messages/it.json";

import { deleteSpell, gotoSpellList } from "./helpers/spells";

/**
 * SPEC-041 T3 — the list's search box finds a record by an alias, against a
 * real database: the unit suite proves each reader sends the alias clause,
 * this proves Postgres answers it. The spell is created through the form,
 * with its aliases, and removed afterwards.
 *
 * T5 — the same spell's expanded card shows its other names under the title.
 */

// A name no seed or other spec uses, and aliases that share no word with it.
const NAME = "Palla di fuoco alias-e2e";
const ALIASES = "Fireball\nBoule de feu";

const COUNT_PATTERN = new RegExp(
  messages.common.list.count
    .replace("{filtered}", "(\\d+)")
    .replace("{total}", "(\\d+)")
    .replace("{item}", "\\S+")
);

async function filteredCount(page: Page): Promise<number> {
  const text = await page.getByText(COUNT_PATTERN).innerText();
  return Number(COUNT_PATTERN.exec(text)?.[1]);
}

test.describe("alias search (SPEC-041 T3)", () => {
  test.beforeEach(async ({ page }) => {
    await deleteSpell(page, NAME);
    await page.goto("/dashboard/dnd5e/admin/spells/new");
    await page
      .getByLabel(messages.common.fields.name.label, { exact: true })
      .fill(NAME);
    await page
      .getByLabel(messages.common.fields.searchAliases.label, { exact: true })
      .fill(ALIASES);
    await page
      .getByRole("button", { name: messages.spells.form.createButton })
      .click();
    await page.waitForURL("**/dashboard/dnd5e/admin/spells");
  });

  test.afterEach(async ({ page }) => {
    await deleteSpell(page, NAME);
  });

  for (const term of ["fireball", "FIREBALL", "fireb", "boule de"]) {
    test(`"${term}" finds the spell, in the list and in the count`, async ({
      page,
    }) => {
      await gotoSpellList(page, term);

      // The spell list is a list of cards, one heading each.
      await expect(page.getByRole("heading", { name: NAME })).toHaveCount(1);
      expect(await filteredCount(page)).toBe(1);
    });
  }

  test("a term spanning two aliases finds nothing", async ({ page }) => {
    await gotoSpellList(page, "fireball boule");

    await expect(page.getByRole("heading", { name: NAME })).toHaveCount(0);
    expect(await filteredCount(page)).toBe(0);
  });

  test('the expanded card shows "Noto anche come" (SPEC-041 T5)', async ({
    page,
  }) => {
    await gotoSpellList(page, NAME);
    const row = page.getByTestId("library-row").filter({
      has: page.getByRole("heading", { name: NAME }),
    });
    await row.getByRole("button", { name: NAME }).click();

    await expect(row.getByTestId("also-known-as")).toHaveText(
      messages.common.fields.searchAliases.alsoKnownAs.replace(
        "{aliases}",
        "Fireball, Boule de feu"
      )
    );
  });
});
