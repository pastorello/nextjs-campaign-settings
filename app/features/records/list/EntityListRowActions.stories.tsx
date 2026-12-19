import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, mocked } from "storybook/test";
import { getTranslations } from "next-intl/server";

import { dm } from "@/.storybook/fixtures/viewers";
import getViewer from "@/app/lib/auth/getViewer";
import PageType from "@/app/lib/definitions/types/PageType";
import type ServerTranslator from "@/app/lib/definitions/types/ServerTranslator";
import EntityListRowActions from "./EntityListRowActions";

/** A row's "Modifica" and its "⋯" menu. */
const meta = {
  loaders: [async () => ({ t: await getTranslations() })],
  args: {
    pageType: PageType.Spell,
    item: { id: 1, name: "Lama di brina" },
    editForm: <p>Modulo di modifica</p>,
    placements: null,
    locale: "it",
  },
  render: (args, { loaded }) => (
    <div className="flex gap-2">
      <EntityListRowActions {...args} t={loaded.t as ServerTranslator} />
    </div>
  ),
  beforeEach: () => {
    mocked(getViewer).mockResolvedValue(dm);
  },
} satisfies Meta<Omit<Parameters<typeof EntityListRowActions>[0], "t">>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Spell: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Modifica Lama di brina" })
    ).toBeVisible();
  },
};
