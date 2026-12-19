import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import PageHeader from "./PageHeader";
import SectionTitle from "./SectionTitle";
import { ButtonLink } from "@/app/components/buttons/ButtonLink";

/**
 * The two headings every page shares (TD-116): `PageHeader` is the page's one
 * `h1`, in Cinzel with the `Ornament` under it (SPEC-035); `SectionTitle` is
 * an in-page `h2`.
 */
const meta = {
  component: PageHeader,
  subcomponents: { SectionTitle },
  args: { children: "Incantesimi" },
} satisfies Meta<typeof PageHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Page: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { level: 1, name: "Incantesimi" })
    ).toBeVisible();
  },
};

export const Section: Story = {
  render: () => <SectionTitle>Scene</SectionTitle>,
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { level: 2, name: "Scene" })
    ).toBeVisible();
  },
};

export const PageWithSections: Story = {
  render: (args) => (
    <div className="space-y-4">
      <PageHeader {...args}>La caduta di Kang</PageHeader>
      <SectionTitle>Scene</SectionTitle>
      <p>…</p>
      <SectionTitle>Bottino</SectionTitle>
      <p>…</p>
    </div>
  ),
};

/** SPEC-037 §5.6: a subtitle line under the ornament, actions on the right. */
export const PageWithSubtitleAndActions: Story = {
  args: {
    subtitle: "Gli incantesimi del tuo mondo.",
    actions: <ButtonLink href="spells/new">Nuovo incantesimo</ButtonLink>,
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("Gli incantesimi del tuo mondo.")
    ).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "Nuovo incantesimo" })
    ).toBeVisible();
  },
};
