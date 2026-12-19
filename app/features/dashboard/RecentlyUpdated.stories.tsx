import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import RecentlyUpdated from "./RecentlyUpdated";

const now = new Date("2026-12-16T12:00:00Z");
const hoursAgo = (hours: number) =>
  new Date(now.getTime() - hours * 60 * 60 * 1000);

/** The overview's "Modificati di recente" (SPEC-038 T4). */
const meta = {
  component: RecentlyUpdated,
  args: {
    now,
    items: [
      { domain: "npc", id: 4, name: "Merla la Rossa", updatedAt: hoursAgo(2) },
      {
        domain: "spells",
        id: 9,
        name: "Fiamma di brace",
        updatedAt: hoursAgo(5),
      },
      { domain: "places", id: 2, name: "Valleferro", updatedAt: hoursAgo(26) },
    ],
  },
} satisfies Meta<typeof RecentlyUpdated>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "Modificati di recente" })
    ).toBeVisible();
    await expect(canvas.getAllByRole("listitem")).toHaveLength(3);
    await expect(
      canvas.getByRole("link", { name: "Merla la Rossa" })
    ).toBeVisible();
    await expect(canvas.getByText("2 ore fa")).toBeVisible();
  },
};

/** No record yet: the section is not drawn at all. */
export const Empty: Story = {
  args: { items: [] },
  play: async ({ canvasElement }) => {
    await expect(
      canvasElement.querySelector("[data-testid=recently-updated]")
    ).toBeNull();
  },
};
