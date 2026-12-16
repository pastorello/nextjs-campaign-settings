import { test, expect, type Locator, type Page } from "@playwright/test";

import messages from "@/messages/it.json";

import {
  createCampaignInDialog,
  ensureCampaignPath,
} from "./helpers/ensureCampaign";
import { chooseStyledOption } from "./helpers/styledSelect";

/**
 * The campaign calendar (SPEC-014 T6): set the campaign's "today", add an
 * event before it and one after it, see the first dimmed as past and the
 * second among the campaign page's upcoming events, then delete both and
 * clear today — through the UI, as the DM would.
 *
 * The dnd5e campaign is created if the test database has none (the
 * campaign has no delete, so it stays for later runs, which reuse it).
 * Every date is in the universal count's year 0 (the first system in
 * every date picker), which sorts before any other event the database
 * holds, so the future event is the first one coming up.
 */

const input = messages.calendar.input;
const list = messages.calendar.campaign.list;
const today = messages.calendar.campaign.today;

// The buttons are client-side; a click that lands before hydration is
// swallowed (seen on CI, 2026-09-18).
const settle = (page: Page) => page.waitForLoadState("networkidle");

/** Types day `day` of January, year 0 of the universal count. */
async function fillDate(scope: Locator, day: number) {
  await chooseStyledOption(scope, input.system, { index: 0 });
  await scope.getByLabel(input.year, { exact: true }).fill("0");
  await chooseStyledOption(scope, input.month, { index: 0 });
  await scope.getByLabel(input.day, { exact: true }).fill(String(day));
}

async function addEvent(page: Page, title: string, day: number) {
  await page.getByRole("button", { name: list.addButton }).click();
  const titleInput = page.getByLabel(
    messages.calendar.event.fields.title.label,
    { exact: true }
  );
  const form = page.locator("form").filter({ has: titleInput });
  await titleInput.fill(title);
  await fillDate(form, day);
  await form
    .getByRole("button", { name: messages.calendar.event.form.createButton })
    .click();
  await expect(eventItem(page, title)).toBeVisible();
}

const eventItem = (page: Page, title: string) =>
  page.getByTestId("campaign-event").filter({ hasText: title });

async function deleteEvent(page: Page, title: string) {
  await eventItem(page, title)
    .getByRole("button", { name: messages.common.form.delete })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: messages.common.form.delete })
    .click();
  await expect(eventItem(page, title)).toHaveCount(0);
}

test.describe("campaign calendar", () => {
  test("today splits past from upcoming, on the calendar and the campaign page", async ({
    page,
  }) => {
    const stamp = Date.now();
    const pastTitle = `E2E Prima ${stamp}`;
    const futureTitle = `E2E Dopo ${stamp}`;

    const campaign = await ensureCampaignPath(page);
    await page.goto(`${campaign}/calendar?view=list`);
    await settle(page);
    await expect(
      page.getByRole("heading", {
        name: messages.calendar.campaign.page.title,
      })
    ).toBeVisible();

    // --- Set today: 10 January, year 0 ------------------------------------
    // SPEC-038 T4: the date is set in a dialog, the page shows a box.
    await page
      .getByTestId("current-day")
      .getByRole("button", { name: messages.calendar.setDateButton })
      .click();
    const currentDay = page.getByTestId("current-day-dialog");
    await fillDate(currentDay, 10);
    await currentDay
      .getByRole("button", { name: messages.common.form.save })
      .click();
    await expect(currentDay).toHaveCount(0);
    await expect(page.getByTestId("current-day-value")).not.toHaveText(
      today.unset
    );

    // --- One event before today, one after -------------------------------
    await addEvent(page, pastTitle, 1);
    await addEvent(page, futureTitle, 20);

    await expect(eventItem(page, pastTitle)).toHaveAttribute(
      "data-timing",
      "past"
    );
    await expect(eventItem(page, pastTitle)).toContainText(list.past);
    await expect(eventItem(page, futureTitle)).toHaveAttribute(
      "data-timing",
      "upcoming"
    );

    // --- The campaign page's calendar tab shows the future one coming up --
    await page.goto(`${campaign}?tab=calendar`);
    const upcoming = page.getByTestId("upcoming-events");
    await expect(upcoming).toContainText(futureTitle);
    await expect(upcoming).not.toContainText(pastTitle);

    // --- Restore: delete both, clear today --------------------------------
    await page.goto(`${campaign}/calendar?view=list`);
    await settle(page);
    await deleteEvent(page, pastTitle);
    await deleteEvent(page, futureTitle);

    await page.getByRole("button", { name: today.clearButton }).click();
    await expect(page.getByTestId("current-day-value")).toHaveText(today.unset);
  });

  test("two campaigns keep their own events (SPEC-032 T3)", async ({
    page,
  }) => {
    const stamp = Date.now();
    const calendars: { title: string; path: string }[] = [];

    for (const [index, title] of [
      `E2E Prima ${stamp}`,
      `E2E Seconda ${stamp}`,
    ].entries()) {
      await page.goto("/dashboard/dnd5e/campaign");
      await settle(page);
      await createCampaignInDialog(page, `E2E Calendario ${index} ${stamp}`);
      await page.waitForURL(/\/dashboard\/dnd5e\/campaign\/\d+$/);
      const path = new URL(page.url()).pathname;
      calendars.push({ title, path });

      await page.goto(`${path}/calendar?view=list`);
      await settle(page);
      await addEvent(page, title, 5 + index);
    }

    // Each calendar shows its own event and none of the other's.
    for (const { title, path } of calendars) {
      await page.goto(`${path}/calendar?view=list`);
      await settle(page);
      await expect(eventItem(page, title)).toBeVisible();
      for (const other of calendars.filter((c) => c.title !== title)) {
        await expect(eventItem(page, other.title)).toHaveCount(0);
      }
    }

    // The campaign's page links to its own calendar.
    const last = calendars.slice(-1)[0];
    if (!last) throw new Error("no campaign was created");
    await page.goto(`${last.path}?tab=calendar`);
    await page
      .getByRole("link", { name: messages.calendar.campaign.link })
      .click();
    await expect(page).toHaveURL(new RegExp(`${last.path}/calendar$`));
    // The grid is the default view (SPEC-037 T5); the event is on the list.
    await page.goto(`${last.path}/calendar?view=list`);
    await settle(page);
    await expect(eventItem(page, last.title)).toBeVisible();

    // Restore: the campaigns have no delete before T4, their events do.
    for (const { title, path } of calendars) {
      await page.goto(`${path}/calendar?view=list`);
      await settle(page);
      await deleteEvent(page, title);
    }
  });
});
