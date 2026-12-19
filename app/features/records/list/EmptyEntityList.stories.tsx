import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { getTranslations } from "next-intl/server";

import PageType from "@/app/lib/definitions/types/PageType";
import type ServerTranslator from "@/app/lib/definitions/types/ServerTranslator";
import EmptyEntityList from "./EmptyEntityList";

/** An admin list with nothing in it yet (SPEC-037 §5.6). */
const meta = {
  loaders: [async () => ({ t: await getTranslations() })],
  args: {
    pageType: PageType.Spell,
    hasLocationFilter: false,
    newItemHref: "/it/new",
  },
  render: (args, { loaded }) => (
    <EmptyEntityList {...args} t={loaded.t as ServerTranslator} />
  ),
} satisfies Meta<Omit<Parameters<typeof EmptyEntityList>[0], "t">>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithCreateLink: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link")).toBeVisible();
  },
};

export const WithoutCreateLink: Story = { args: { newItemHref: undefined } };
