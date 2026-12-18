import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { ButtonLink } from "@/app/components/buttons/ButtonLink";
import EmptyState from "./EmptyState";

/**
 * A list with nothing to show (SPEC-037 §5.6): a title, one line on what
 * the section holds and, for a DM, "Crea il primo…".
 */
const meta = {
  component: EmptyState,
  args: {
    title: "Nessun avversario, per ora",
    description:
      "Le creature e i nemici dei tuoi incontri: grado, difficoltà, soglie di danno e attacco.",
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

/** What a player sees: no action. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", {
        level: 2,
        name: "Nessun avversario, per ora",
      })
    ).toBeVisible();
    await expect(canvas.queryByRole("link")).toBeNull();
  },
};

export const WithCreateFirst: Story = {
  args: {
    action: (
      <ButtonLink href="adversaries/new">Crea il primo avversario</ButtonLink>
    ),
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Crea il primo avversario" })
    ).toBeVisible();
  },
};
