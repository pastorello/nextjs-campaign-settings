import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import LibraryRow from "./LibraryRow";

/**
 * The one compendium row (SPEC-038 T3): image or placeholder, name and
 * subtitle on the left, metadata on the right, a chevron that opens the card.
 */
const meta = {
  component: LibraryRow,
  args: {
    name: "Lama del crepuscolo",
    subtitle: "Richiede sintonia",
    meta: (
      <>
        <span className="block">Arma</span>
        <span className="block text-ink-muted">Rara</span>
      </>
    ),
    children: <p>Una lama che si oscura quando il sole tramonta.</p>,
  },
  decorators: [
    (Story) => (
      <div className="w-[720px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof LibraryRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Collapsed: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "Lama del crepuscolo" })
    ).toBeVisible();
    await expect(canvas.getByText("Rara")).toBeVisible();
  },
};

export const Expanded: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));
    await expect(
      canvas.getByText("Una lama che si oscura quando il sole tramonta.")
    ).toBeVisible();
  },
};

/** A control of its own, beside the button, and the chevron on its own. */
export const WithActions: Story = {
  args: {
    actions: (
      <a href="#gilda" className="text-accent hover:underline">
        Gilda dei cartografi
      </a>
    ),
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Mostra dettagli" })
    ).toBeVisible();
  },
};
