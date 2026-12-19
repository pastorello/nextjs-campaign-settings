import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, within } from "storybook/test";

import { dashboardPath } from "@/i18n/dashboardPath";

import LocaleSwitcher from "./LocaleSwitcher";
import MobileNav from "./MobileNav";
import SystemSwitcher from "./SystemSwitcher";

/**
 * The header's menu below `md` (SPEC-037 §5.3): a drawer with every section
 * and its pages, the system switch, and the account rows, so a phone
 * reaches the whole app.
 */
const meta = {
  component: MobileNav,
  args: {
    isPlayer: false,
    switcher: <SystemSwitcher isNative />,
    footer: <LocaleSwitcher isNative />,
  },
  parameters: {
    layout: "fullscreen",
    nextjs: {
      navigation: {
        pathname: dashboardPath("dnd5e", "/npc"),
        segments: [["system", "dnd5e"]],
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="bg-accent p-2">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MobileNav>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Apri il menu" }));
    const drawer = await screen.findByRole("dialog");
    const nav = within(drawer).getByRole("navigation", {
      name: "Navigazione principale",
    });
    for (const section of ["Campagna", "Mondo", "Compendio", "Gestione"]) {
      await expect(
        within(nav).getByRole("group", { name: section })
      ).toBeVisible();
    }
    await expect(
      within(nav).getByRole("link", { name: "Personaggi" })
    ).toHaveAttribute("aria-current", "page");
    await expect(
      within(drawer).getByRole("combobox", { name: /sistema/i })
    ).toBeVisible();

    await userEvent.click(
      within(drawer).getByRole("button", { name: "Chiudi il menu" })
    );
    await expect(screen.queryByRole("dialog")).toBeNull();
  },
};
