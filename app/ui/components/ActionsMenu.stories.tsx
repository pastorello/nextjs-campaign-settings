import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, userEvent, within } from "storybook/test";

import ActionsMenu from "./ActionsMenu";

/**
 * A row's "⋯" menu (SPEC-037 §5.6, SPEC-038 T5): the destructive entry
 * sits last, after a rule.
 */
const meta = {
  component: ActionsMenu,
  args: {
    label: "Altre azioni per Merla",
    items: [
      { key: "delete", label: "Elimina…", onSelect: fn(), danger: true },
      { key: "password", label: "Nuova password", onSelect: fn() },
      { key: "disable", label: "Disattiva", onSelect: fn(), disabled: true },
    ],
  },
} satisfies Meta<typeof ActionsMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Altre azioni per Merla" })
    );
    const menu = await screen.findByRole("menu");
    const items = within(menu).getAllByRole("menuitem");
    await expect(items.map((item) => item.textContent)).toEqual([
      "Nuova password",
      "Disattiva",
      "Elimina…",
    ]);
    await expect(within(menu).getByRole("separator")).toBeInTheDocument();
    await userEvent.click(items[0]!);
    await expect(args.items[1]!.onSelect).toHaveBeenCalled();
  },
};
