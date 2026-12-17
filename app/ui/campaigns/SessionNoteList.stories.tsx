import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, mocked, screen, waitFor, within } from "storybook/test";

import { day, human, systems } from "@/.storybook/fixtures/calendar";
import deleteSessionNoteById from "@/app/lib/data/campaigns/deleteSessionNoteById";
import type SessionNote from "@/app/lib/definitions/interfaces/campaign/SessionNote";
import SessionNoteList from "./SessionNoteList";

/** Story fixtures; invented prose (CLAUDE.md, 2026-10-15). */
const notes: SessionNote[] = [
  {
    id: 3,
    campaignId: 1,
    adventureId: 2,
    playedOn: "2026-12-12",
    worldDay: day(12),
    title: "Il patto al molo",
    body: "<h3>Al molo</h3><p>La compagnia accetta il patto con <strong>Mira</strong>, che promette un passaggio verso Skreebar.</p>",
    visibleToPlayers: true,
    createdAt: new Date("2026-12-12T22:00:00Z"),
    updatedAt: new Date("2026-12-12T22:00:00Z"),
  },
  {
    id: 2,
    campaignId: 1,
    adventureId: null,
    playedOn: "2026-12-05",
    worldDay: null,
    title: "Sessione 2",
    body: "<p>Il colpo di scena: il faro era spento di proposito.</p>",
    visibleToPlayers: false,
    createdAt: new Date("2026-12-05T22:00:00Z"),
    updatedAt: new Date("2026-12-05T22:00:00Z"),
  },
  {
    id: 1,
    campaignId: 1,
    adventureId: 1,
    playedOn: "2026-11-28",
    worldDay: day(3),
    title: "Sessione 1",
    body: null,
    visibleToPlayers: true,
    createdAt: new Date("2026-11-28T22:00:00Z"),
    updatedAt: new Date("2026-11-28T22:00:00Z"),
  },
];

/** The campaign's session diary, newest first (SPEC-039 §5.2). */
const meta = {
  component: SessionNoteList,
  args: {
    campaignId: 1,
    notes,
    total: notes.length,
    pageCount: 1,
    currentDay: day(14),
    adventureOptions: [
      { value: 1, label: "Il faro spento" },
      { value: 2, label: "La Mano Nera" },
    ],
    systems,
    displaySystem: human,
  },
} satisfies Meta<typeof SessionNoteList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    const items = canvas.getAllByTestId("session-note");
    await expect(items).toHaveLength(3);
    await expect(
      within(items[1]!).getByText("Nascosta ai giocatori")
    ).toBeVisible();
  },
};

export const OpenNote: Story = {
  play: async ({ canvas, userEvent }) => {
    const first = within(canvas.getAllByTestId("session-note")[0]!);
    await userEvent.click(first.getByRole("button", { name: "Leggi" }));
    await expect(first.getByText("Mira").tagName).toBe("STRONG");
  },
};

export const Empty: Story = {
  args: { notes: [], total: 0 },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText("Nessuna sessione annotata")).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "Nuova sessione" })
    );
    await expect(canvas.getByTestId("session-note-form")).toBeVisible();
  },
};

export const Delete: Story = {
  beforeEach: () => {
    mocked(deleteSessionNoteById).mockResolvedValue(undefined);
  },
  play: async ({ canvas, userEvent }) => {
    const first = within(canvas.getAllByTestId("session-note")[0]!);
    await userEvent.click(first.getByRole("button", { name: "Elimina" }));
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Elimina" })
    );
    await waitFor(() => expect(deleteSessionNoteById).toHaveBeenCalledWith(3));
  },
};

/** A diary past one page gets the pager. */
export const Paged: Story = {
  args: { pageCount: 3, total: 70 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Pagina 2" })).toBeVisible();
  },
};
