import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent } from "storybook/test";

import { day, human } from "@/.storybook/fixtures/calendar";
import type SessionNote from "@/app/lib/definitions/interfaces/campaign/SessionNote";
import PlayerDiary from "./PlayerDiary";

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
    id: 1,
    campaignId: 1,
    adventureId: null,
    playedOn: "2026-11-28",
    worldDay: null,
    title: "Sessione 1",
    body: null,
    visibleToPlayers: true,
    createdAt: new Date("2026-11-28T22:00:00Z"),
    updatedAt: new Date("2026-11-28T22:00:00Z"),
  },
];

/** The player's read-only diary, newest first (SPEC-039 §5.4). */
const meta = {
  component: PlayerDiary,
  args: { notes, pageCount: 1, displaySystem: human },
} satisfies Meta<typeof PlayerDiary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByTestId("session-note")).toHaveLength(2);
    await expect(canvas.queryByRole("button", { name: "Modifica" })).toBeNull();
    await expect(
      canvas.queryByRole("button", { name: "Nuova sessione" })
    ).toBeNull();
  },
};

export const OpenEntry: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Leggi" }));
    await expect(
      canvas.getByRole("heading", { name: "Al molo" })
    ).toBeVisible();
  },
};

/** `?note=` opened this entry: it shows in full from the start. */
export const Focused: Story = {
  args: { focusId: 3 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Chiudi" })).toBeVisible();
  },
};

export const Empty: Story = {
  args: { notes: [] },
};
