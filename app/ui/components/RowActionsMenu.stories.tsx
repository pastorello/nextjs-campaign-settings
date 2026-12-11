import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, mocked, screen, spyOn, waitFor } from "storybook/test";

import { landmarks, zones } from "@/.storybook/fixtures/zones";
import fetchZoneLandmarks from "@/app/lib/data/maps/fetchZoneLandmarks";
import fetchZones from "@/app/lib/data/maps/fetchZones";
import PageType from "@/app/lib/definitions/types/PageType";
import RowActionsMenu from "./RowActionsMenu";

/**
 * An admin row's "⋯" menu (SPEC-037 §5.6): "Posiziona sulla mappa" for an
 * NPC or a deity, the row's Markdown export, then "Elimina…" in `danger`
 * after a rule. Each entry opens its dialog outside the menu.
 */
const meta = {
  component: RowActionsMenu,
  args: {
    pageType: PageType.Npc,
    id: 1,
    name: "Ariosto",
    exportHref: "/api/export/npc?id=1&locale=it",
    placement: {
      current: {
        zoneId: 5,
        poiId: 9,
        place: "Taverna del Corvo",
        plane: null,
      },
      unknownLabel: "Sconosciuta",
    },
  },
  beforeEach: () => {
    mocked(fetchZones).mockResolvedValue(zones);
    mocked(fetchZoneLandmarks).mockResolvedValue(landmarks);
  },
} satisfies Meta<typeof RowActionsMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

type PlayContext = Parameters<NonNullable<Story["play"]>>[0];

async function openMenu({ canvas, userEvent }: PlayContext) {
  await userEvent.click(
    canvas.getByRole("button", { name: "Altre azioni per Ariosto" })
  );
  return screen.findByRole("menu");
}

/** An NPC's menu: all three entries, "Elimina…" last and in `danger`. */
export const Npc: Story = {
  play: async (context) => {
    await openMenu(context);
    const items = screen.getAllByRole("menuitem");
    await expect(items.map((item) => item.textContent)).toEqual([
      "Posiziona sulla mappa",
      "Esporta in Markdown",
      "Elimina…",
    ]);
    await expect(items[1]).toHaveAttribute(
      "href",
      "/api/export/npc?id=1&locale=it"
    );
    await expect(items[1]).toHaveAttribute("download");
    await expect(items[2]).toHaveClass("text-danger");
  },
};

/** A domain with no place: no "Posiziona sulla mappa". */
export const Spell: Story = {
  args: {
    pageType: PageType.Spell,
    exportHref: "/api/export/spells?id=1&locale=it",
    placement: undefined,
  },
  play: async (context) => {
    await openMenu(context);
    await expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent)
    ).toEqual(["Esporta in Markdown", "Elimina…"]);
  },
};

/** "Posiziona sulla mappa" opens the assignment dialog, the menu closed. */
export const Place: Story = {
  play: async (context) => {
    await openMenu(context);
    await context.userEvent.click(
      screen.getByRole("menuitem", { name: "Posiziona sulla mappa" })
    );
    await expect(await screen.findByRole("dialog")).toBeVisible();
    await expect(screen.queryByRole("menu")).toBeNull();
  },
};

/** "Elimina…" asks first, then calls the domain's `DELETE` route. */
export const Delete: Story = {
  beforeEach: () => {
    spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ success: true }), {
        headers: { "Content-Type": "application/json" },
      })
    );
  },
  play: async (context) => {
    await openMenu(context);
    await context.userEvent.click(
      screen.getByRole("menuitem", { name: "Elimina…" })
    );
    const dialog = await screen.findByRole("dialog");
    await expect(dialog).toHaveTextContent(
      'Elimina definitivamente "Ariosto"?'
    );
    await context.userEvent.click(
      screen.getByRole("button", { name: "Elimina" })
    );
    await waitFor(() =>
      expect(globalThis.fetch).toHaveBeenCalledWith("/api/npc/1", {
        method: "DELETE",
      })
    );
  },
};

/** A player never places anything (SPEC-022 T8b). */
export const PlayerCannotPlace: Story = {
  globals: { viewer: "player" },
  play: async (context) => {
    await openMenu(context);
    await expect(
      screen.queryByRole("menuitem", { name: "Posiziona sulla mappa" })
    ).toBeNull();
  },
};
