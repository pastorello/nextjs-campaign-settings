import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, mocked, waitFor } from "storybook/test";

import { day, human, systems } from "@/.storybook/fixtures/calendar";
import createSessionNote from "@/app/lib/data/campaigns/createSessionNote";
import updateSessionNote from "@/app/lib/data/campaigns/updateSessionNote";
import SessionNoteForm from "./SessionNoteForm";

/** Adding or editing an entry of the session diary (SPEC-039 §5.2). */
const meta = {
  component: SessionNoteForm,
  args: {
    campaignId: 1,
    noteCount: 3,
    currentDay: day(10),
    adventureOptions: [
      { value: 1, label: "Il faro spento" },
      { value: 2, label: "La Mano Nera" },
    ],
    systems,
    displaySystemId: human.id,
    onCancel: fn(),
    onSaved: fn(),
  },
} satisfies Meta<typeof SessionNoteForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const New: Story = {
  beforeEach: () => {
    mocked(createSessionNote).mockResolvedValue({ ok: true });
  },
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByLabelText("Titolo")).toHaveValue("Sessione 4");
    await expect(
      canvas.getByRole("group", { name: "Giorno nel mondo" })
    ).toBeVisible();
    await expect(canvas.getByLabelText("Visibile ai giocatori")).toBeChecked();
    await userEvent.click(
      canvas.getByRole("button", { name: "Aggiungi sessione" })
    );
    await waitFor(() =>
      expect(createSessionNote).toHaveBeenCalledWith(
        expect.objectContaining({
          campaignId: 1,
          title: "Sessione 4",
          worldDay: day(10),
          visibleToPlayers: true,
        })
      )
    );
    await waitFor(() => expect(args.onSaved).toHaveBeenCalled());
  },
};

export const Editing: Story = {
  args: {
    note: {
      id: 4,
      campaignId: 1,
      adventureId: 2,
      playedOn: "2026-12-12",
      worldDay: null,
      title: "Il patto al molo",
      body: "<p>La compagnia accetta il patto con <strong>Mira</strong>.</p>",
      visibleToPlayers: false,
      createdAt: new Date("2026-12-12T22:00:00Z"),
      updatedAt: new Date("2026-12-12T22:00:00Z"),
    },
  },
  beforeEach: () => {
    mocked(updateSessionNote).mockResolvedValue({ ok: true });
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByLabelText("Titolo")).toHaveValue(
      "Il patto al molo"
    );
    await expect(
      canvas.getByLabelText("Visibile ai giocatori")
    ).not.toBeChecked();
    await userEvent.click(
      canvas.getByRole("button", { name: "Salva sessione" })
    );
    await waitFor(() =>
      expect(updateSessionNote).toHaveBeenCalledWith(
        expect.objectContaining({ id: 4, adventureId: 2, worldDay: null })
      )
    );
  },
};

/** A world with no date systems: the note has no in-world day. */
export const NoDateSystems: Story = {
  args: { systems: [] },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByLabelText("Indica il giorno nel mondo")
    ).not.toBeInTheDocument();
  },
};
