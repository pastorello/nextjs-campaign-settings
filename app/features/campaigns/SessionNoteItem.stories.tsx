import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { human, systems } from "@/.storybook/fixtures/calendar";
import type SessionNote from "@/app/lib/definitions/interfaces/campaign/SessionNote";
import SessionNoteItem from "./SessionNoteItem";

/** Story fixture; invented prose (CLAUDE.md, 2026-10-15). */
const note: SessionNote = {
  id: 2,
  campaignId: 1,
  adventureId: 2,
  playedOn: "2026-12-05",
  worldDay: null,
  title: "Sessione 2",
  body: "<p>Il faro era spento di proposito.</p>",
  visibleToPlayers: true,
  createdAt: new Date("2026-12-05T22:00:00Z"),
  updatedAt: new Date("2026-12-05T22:00:00Z"),
};

const meta = {
  component: SessionNoteItem,
  args: {
    note,
    isEditing: false,
    formProps: {
      campaignId: 1,
      noteCount: 2,
      currentDay: null,
      adventureOptions: [{ label: "Il faro spento", value: 2 }],
      systems,
      displaySystemId: human.id,
    },
    displaySystem: human,
    isInitiallyOpen: false,
    onEdit: fn(),
    onDoneEditing: fn(),
    onDelete: fn(),
  },
  decorators: [
    (Story) => (
      <ul>
        <Story />
      </ul>
    ),
  ],
} satisfies Meta<typeof SessionNoteItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Read: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Il faro spento/)).toBeVisible();
    await expect(canvas.getByRole("listitem")).toHaveAttribute(
      "id",
      "session-note-2"
    );
  },
};

export const Editing: Story = {
  args: { isEditing: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByDisplayValue("Sessione 2")).toBeVisible();
  },
};
