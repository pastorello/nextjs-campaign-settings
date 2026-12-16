import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";

import { dm, player } from "@/.storybook/fixtures/viewers";
import { dashboardPath } from "@/i18n/dashboardPath";

import AccountMenu from "./AccountMenu";
import DashboardHeader from "./DashboardHeader";
import HeaderSearch from "./HeaderSearch";
import HeaderSections from "./HeaderSections";
import SectionItems from "./SectionItems";

/**
 * The dashboard's two-row header (SPEC-037 §5.1), an async Server
 * Component: sections, search, the system switch and the account menu on
 * the red band, the current section's pages below. A player gets the pages
 * open to them and the campaign selector instead of the system switch.
 */
const meta = {
  component: DashboardHeader,
  subcomponents: { HeaderSections, SectionItems, HeaderSearch, AccountMenu },
  args: { viewer: dm, system: "dnd5e" },
  parameters: {
    layout: "fullscreen",
    nextjs: {
      navigation: {
        pathname: dashboardPath("dnd5e", "/spells"),
        segments: [["system", "dnd5e"]],
      },
    },
  },
} satisfies Meta<typeof DashboardHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DungeonMaster: Story = {
  play: async ({ canvas, userEvent }) => {
    const main = await canvas.findByRole("navigation", {
      name: "Navigazione principale",
    });
    await expect(
      within(main).getByRole("link", { name: "Compendio" })
    ).toHaveAttribute("aria-current", "true");
    await expect(
      canvas.getByRole("link", { name: "Incantesimi" })
    ).toHaveAttribute("aria-current", "page");
    await expect(
      // Styled on a desktop (the DM's choice, 2026-12-16).
      canvas.getByRole("button", { name: /sistema/i })
    ).toBeVisible();

    await userEvent.click(
      canvas.getByRole("button", { name: /account, lingua/i })
    );
    await expect(canvas.getByRole("button", { name: "Lingua" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Esci" })).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "Il mio account" })
    ).toBeVisible();
  },
};

/** An admin list's "new" form is its section's page. */
export const DaggerheartAdminForm: Story = {
  args: { system: "daggerheart" },
  parameters: {
    nextjs: {
      navigation: {
        pathname: dashboardPath("daggerheart", "/admin/adversaries/new"),
        segments: [["system", "daggerheart"]],
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("link", { name: "Incontri e bottino" })
    ).toHaveAttribute("aria-current", "true");
    await expect(
      canvas.getByRole("link", { name: "Avversari" })
    ).toHaveAttribute("aria-current", "page");
    await expect(
      canvas.queryByRole("link", { name: "Incantesimi" })
    ).toBeNull();
  },
};

export const Player: Story = {
  args: { viewer: player },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("button", { name: /campagna/i })
    ).toBeVisible();
    await expect(canvas.queryByRole("button", { name: /sistema/i })).toBeNull();
    await expect(canvas.queryByRole("link", { name: "Gestione" })).toBeNull();
  },
};

/** A page no section holds: no section is current, no second row. */
export const OnSearch: Story = {
  parameters: {
    nextjs: {
      navigation: {
        pathname: dashboardPath("dnd5e", "/search"),
        segments: [["system", "dnd5e"]],
      },
    },
  },
  play: async ({ canvas }) => {
    const main = await canvas.findByRole("navigation", {
      name: "Navigazione principale",
    });
    for (const link of within(main).getAllByRole("link")) {
      await expect(link).not.toHaveAttribute("aria-current");
    }
  },
};
