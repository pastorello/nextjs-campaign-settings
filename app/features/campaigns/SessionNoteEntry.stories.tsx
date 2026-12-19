import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent } from "storybook/test";

import { day, human } from "@/.storybook/fixtures/calendar";
import type SessionNote from "@/app/lib/definitions/interfaces/campaign/SessionNote";
import SessionNoteEntry from "./SessionNoteEntry";

/** Story fixture; invented prose (CLAUDE.md, 2026-10-15). */
const note: SessionNote = {
  id: 3,
  campaignId: 1,
  adventureId: 2,
  playedOn: "2026-12-12",
  worldDay: day(12),
  title: "Il patto al molo",
  body: "<p>La compagnia accetta il patto con Mira.</p><p>Si salpa all'alba.</p>",
  visibleToPlayers: true,
  createdAt: new Date("2026-12-12T22:00:00Z"),
  updatedAt: new Date("2026-12-12T22:00:00Z"),
};

const meta = {
  component: SessionNoteEntry,
  args: {
    note,
    adventure: "Il faro spento",
    displaySystem: human,
    onEdit: fn(),
    onDelete: fn(),
  },
} satisfies Meta<typeof SessionNoteEntry>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Il faro spento/)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Leggi" }));
    await expect(canvas.getByText("Si salpa all'alba.")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Chiudi" })).toBeVisible();
  },
};

export const Open: Story = {
  args: { isInitiallyOpen: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Si salpa all'alba.")).toBeVisible();
  },
};

export const HiddenFromPlayers: Story = {
  args: {
    note: { ...note, visibleToPlayers: false, body: null },
    adventure: null,
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("button", { name: "Leggi" })
    ).not.toBeInTheDocument();
  },
};

export const ReadOnly: Story = {
  args: { headingLevel: 2 },
  render: (args) => (
    <SessionNoteEntry {...args} onEdit={undefined} onDelete={undefined} />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("heading", { level: 2 })).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: "Modifica" })
    ).not.toBeInTheDocument();
  },
};
