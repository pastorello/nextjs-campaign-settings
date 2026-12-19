import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";
import { getTranslations } from "next-intl/server";

import { spells } from "@/.storybook/fixtures/spells";
import type ListItem from "@/app/lib/definitions/interfaces/ListItem";
import PageType from "@/app/lib/definitions/types/PageType";
import type ServerTranslator from "@/app/lib/definitions/types/ServerTranslator";
import EntityListTable from "./EntityListTable";

/** The admin list's table, from `md` up, with its column headers. */
const meta = {
  loaders: [async () => ({ t: await getTranslations() })],
  args: {
    pageType: PageType.Spell,
    items: spells as unknown as ListItem[],
    optionBundle: undefined,
    thumbnail: () => null,
    rowActions: fn(() => <button type="button">Modifica</button>),
  },
  render: (args, { loaded }) => (
    <EntityListTable {...args} t={loaded.t as ServerTranslator} />
  ),
} satisfies Meta<Omit<Parameters<typeof EntityListTable>[0], "t">>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Spells: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Lama di brina")).toBeVisible();
    await expect(
      canvas.getAllByRole("button", { name: "Modifica" })
    ).toHaveLength(spells.length);
  },
};
