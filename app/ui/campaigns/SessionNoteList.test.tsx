import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { universalCountFixture as universal } from "@/app/lib/calendar/dateSystemFixtures";
import type SessionNote from "@/app/lib/definitions/interfaces/campaign/SessionNote";
import en from "@/messages/en.json";

vi.mock("next-intl", async () => await vi.importActual("next-intl"));

const { refresh, deleteSessionNoteById } = vi.hoisted(() => ({
  refresh: vi.fn(),
  deleteSessionNoteById: vi.fn(),
}));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/dnd5e/campaign/3",
  useSearchParams: () => new URLSearchParams("tab=notes"),
}));
vi.mock("@/app/lib/data/campaigns/deleteSessionNoteById", () => ({
  default: deleteSessionNoteById,
}));
vi.mock("@/app/lib/notifications/notify", () => ({
  notifyError: vi.fn(),
  notifySuccess: vi.fn(),
}));
vi.mock("./SessionNoteForm", () => ({
  default: ({ note }: { note?: SessionNote }) => (
    <div data-testid="session-note-form">{note?.title ?? "new"}</div>
  ),
}));

import SessionNoteList from "./SessionNoteList";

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
    visibleToPlayers: false,
  },
  base,
];

function renderList(list = notes, pageCount = 1) {
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <SessionNoteList
        campaignId={3}
        notes={list}
        total={list.length}
        pageCount={pageCount}
        currentDay={null}
        adventureOptions={[{ value: 7, label: "Il ritorno" }]}
        systems={[universal]}
        displaySystem={universal}
      />
    </NextIntlClientProvider>
  );
}

describe("SessionNoteList (SPEC-039 T3)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    deleteSessionNoteById.mockResolvedValue(undefined);
  });

  it("lists each note with its date, title, adventure and first line, in the order given", () => {
    renderList();

    const items = screen.getAllByTestId("session-note");
    expect(items).toHaveLength(2);
    const first = within(items[0]!);
    expect(first.getByRole("heading", { name: "Al porto" })).toBeVisible();
    expect(first.getByText(/December 12, 2026/)).toBeVisible();
    expect(first.getByText(/Il ritorno/)).toBeVisible();
    expect(first.getByText("Il molo")).toBeVisible();
    expect(first.getByText("Hidden from players")).toBeVisible();
    expect(
      within(items[1]!).queryByText("Hidden from players")
    ).not.toBeInTheDocument();
    expect(
      within(items[1]!).queryByRole("button", { name: "Read" })
    ).not.toBeInTheDocument();
  });

  it("opens the whole note, formatted", () => {
    renderList();
    const first = within(screen.getAllByTestId("session-note")[0]!);

    fireEvent.click(first.getByRole("button", { name: "Read" }));

    expect(first.getByText("mente").tagName).toBe("STRONG");
    fireEvent.click(first.getByRole("button", { name: "Close" }));
    expect(first.queryByText("mente")).not.toBeInTheDocument();
  });

  it("shows the empty state with Nuova sessione, which opens the form", () => {
    renderList([]);

    expect(screen.getByTestId("empty-state")).toHaveTextContent(
      "No sessions recorded"
    );
    fireEvent.click(screen.getByRole("button", { name: "New session" }));
    expect(screen.getByTestId("session-note-form")).toHaveTextContent("new");
    expect(screen.queryByTestId("empty-state")).not.toBeInTheDocument();
  });

  it("edits a note in its own row", () => {
    renderList();

    fireEvent.click(
      within(screen.getAllByTestId("session-note")[1]!).getByRole("button", {
        name: "Edit",
      })
    );

    expect(screen.getByTestId("session-note-form")).toHaveTextContent(
      "Sessione 1"
    );
  });

  it("deletes a note only once confirmed", async () => {
    renderList();

    fireEvent.click(
      within(screen.getAllByTestId("session-note")[0]!).getByRole("button", {
        name: "Delete",
      })
    );
    expect(deleteSessionNoteById).not.toHaveBeenCalled();
    // jsdom does not make the page inert behind a modal <dialog>, so the
    // confirmation is looked up inside the dialog.
    fireEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Delete",
      })
    );

    await waitFor(() => expect(deleteSessionNoteById).toHaveBeenCalledWith(2));
    expect(refresh).toHaveBeenCalled();
  });

  it("pages when the diary passes one page", () => {
    renderList(notes, 2);

    expect(screen.getByRole("link", { name: "Page 2" })).toHaveAttribute(
      "href",
      "/dashboard/dnd5e/campaign/3?tab=notes&page=2"
    );
  });
});
