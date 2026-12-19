import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { universalCountFixture as universal } from "@/app/lib/calendar/dateSystemFixtures";
import type SessionNote from "@/app/lib/definitions/interfaces/campaign/SessionNote";
import en from "@/messages/en.json";

vi.mock("next-intl", async () => await vi.importActual("next-intl"));

const { refresh, createSessionNote, updateSessionNote } = vi.hoisted(() => ({
  refresh: vi.fn(),
  createSessionNote: vi.fn(),
  updateSessionNote: vi.fn(),
}));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("@/app/lib/data/campaigns/createSessionNote", () => ({
  default: createSessionNote,
}));
vi.mock("@/app/lib/data/campaigns/updateSessionNote", () => ({
  default: updateSessionNote,
}));
vi.mock("@/app/lib/notifications/notify", () => ({ notifyError: vi.fn() }));
// The editor is TipTap; a textarea stands in for it, same props.
vi.mock("@/app/features/records/forms/inputs/RichTextInput", () => ({
  default: ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
  }) => (
    <textarea
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}));

import SessionNoteForm, { SessionNoteFormProps } from "./SessionNoteForm";

const systems = [{ ...universal, isDefault: true }];

function renderForm(props: Partial<SessionNoteFormProps> = {}) {
  const onSaved = vi.fn();
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <SessionNoteForm
        campaignId={3}
        noteCount={2}
        currentDay={1000}
        adventureOptions={[{ value: 7, label: "Il porto" }]}
        systems={systems}
        onCancel={vi.fn()}
        onSaved={onSaved}
        {...props}
      />
    </NextIntlClientProvider>
  );
  return onSaved;
}

const note: SessionNote = {
  id: 9,
  campaignId: 3,
  adventureId: 7,
  playedOn: "2026-11-30",
  worldDay: null,
  title: "Il ritorno",
  body: "<p>Old</p>",
  visibleToPlayers: false,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("SessionNoteForm (SPEC-039 T3)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 17, 21, 0));
    createSessionNote.mockResolvedValue({ ok: true });
    updateSessionNote.mockResolvedValue({ ok: true });
  });

  it("opens a new note on today, as the next session, on the campaign's current day, shared", async () => {
    const onSaved = renderForm();

    expect(screen.getByLabelText("Date played")).toHaveValue("2026-12-17");
    expect(screen.getByLabelText("Title")).toHaveValue("Session 3");
    expect(
      screen.getByRole("group", { name: "In-world day" })
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Hour")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Visible to players")).toBeChecked();

    fireEvent.click(screen.getByRole("button", { name: "Add session" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(createSessionNote).toHaveBeenCalledWith({
      campaignId: 3,
      playedOn: "2026-12-17",
      title: "Session 3",
      worldDay: 1000,
      adventureId: null,
      body: null,
      visibleToPlayers: true,
    });
    expect(refresh).toHaveBeenCalled();
  });

  it("leaves the in-world day out when unticked, or when the campaign has no today", () => {
    renderForm({ currentDay: null });

    expect(screen.getByLabelText("Give the in-world day")).not.toBeChecked();
    expect(
      screen.queryByRole("group", { name: "In-world day" })
    ).not.toBeInTheDocument();
  });

  it("asks for no in-world day when there are no date systems", () => {
    renderForm({ systems: [] });

    expect(
      screen.queryByLabelText("Give the in-world day")
    ).not.toBeInTheDocument();
  });

  it("edits a note in place, keeping its own values", async () => {
    renderForm({ note });

    expect(screen.getByLabelText("Title")).toHaveValue("Il ritorno");
    expect(screen.getByLabelText("Visible to players")).not.toBeChecked();
    fireEvent.change(screen.getByLabelText("What happened"), {
      target: { value: "<p>New</p>" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save session" }));

    await waitFor(() => expect(updateSessionNote).toHaveBeenCalled());
    expect(updateSessionNote).toHaveBeenCalledWith({
      id: 9,
      playedOn: "2026-11-30",
      title: "Il ritorno",
      worldDay: null,
      adventureId: 7,
      body: "<p>New</p>",
      visibleToPlayers: false,
    });
    expect(createSessionNote).not.toHaveBeenCalled();
  });

  it("shows the action's field errors and stays open", async () => {
    createSessionNote.mockResolvedValue({
      ok: false,
      errors: { title: [{ key: "tooShort", values: { minimum: 1 } }] },
    });
    const onSaved = renderForm();

    fireEvent.click(screen.getByRole("button", { name: "Add session" }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Title")
    );
    expect(onSaved).not.toHaveBeenCalled();
  });
});
