import { fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";

import { universalCountFixture as universal } from "@/app/lib/calendar/dateSystemFixtures";
import type SessionNote from "@/app/lib/definitions/interfaces/campaign/SessionNote";
import en from "@/messages/en.json";

vi.mock("next-intl", async () => await vi.importActual("next-intl"));
vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/dnd5e/diary",
  useSearchParams: () => new URLSearchParams(),
}));

import PlayerDiary from "./PlayerDiary";

const base: SessionNote = {
  id: 1,
  campaignId: 3,
  adventureId: null,
  playedOn: "2026-12-12",
  worldDay: null,
  title: "Sessione 1",
  body: null,
  visibleToPlayers: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};
const notes: SessionNote[] = [
  {
    ...base,
    id: 2,
    title: "Al porto",
    adventureId: 7,
    worldDay: 365,
    body: "<h3>Il molo</h3><p>Mira <strong>mente</strong>.</p>",
  },
  base,
];

function renderDiary(props: Partial<Parameters<typeof PlayerDiary>[0]> = {}) {
  return render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <PlayerDiary
        notes={notes}
        pageCount={1}
        displaySystem={universal}
        {...props}
      />
    </NextIntlClientProvider>
  );
}

describe("PlayerDiary (SPEC-039 T3b)", () => {
  it("lists the entries read-only, with no DM action", () => {
    renderDiary();

    const items = screen.getAllByTestId("session-note");
    expect(items).toHaveLength(2);
    expect(
      within(items[0]!).getByRole("heading", { name: "Al porto" })
    ).toBeTruthy();
    expect(items[0]!.id).toBe("session-note-2");
    expect(within(items[0]!).getByText("Il molo")).toBeTruthy();
    for (const name of [
      en.common.table.edit,
      en.common.form.delete,
      en.sessionNote.list.addButton,
    ]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
    // An entry hidden from the players never reaches here, so no marker.
    expect(screen.queryByText(en.sessionNote.list.hidden)).toBeNull();
  });

  it("opens and closes an entry's whole body", () => {
    renderDiary();
    const entry = screen.getAllByTestId("session-note")[0]!;

    fireEvent.click(
      within(entry).getByRole("button", { name: en.sessionNote.list.open })
    );
    expect(
      within(entry).getByRole("heading", { name: "Il molo" })
    ).toBeTruthy();
    fireEvent.click(
      within(entry).getByRole("button", { name: en.sessionNote.list.close })
    );
    expect(
      within(entry).queryByRole("heading", { name: "Il molo" })
    ).toBeNull();
  });

  it("shows the entry `?note=` asked for in full", () => {
    renderDiary({ focusId: 2 });

    const entry = screen.getAllByTestId("session-note")[0]!;
    expect(
      within(entry).getByRole("heading", { name: "Il molo" })
    ).toBeTruthy();
  });

  it("says when the diary has no entry yet, with no action", () => {
    renderDiary({ notes: [] });

    expect(screen.getByText(en.sessionNote.diary.emptyTitle)).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
