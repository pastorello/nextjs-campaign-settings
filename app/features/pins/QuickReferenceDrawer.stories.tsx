import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, waitFor } from "storybook/test";

import QuickReferenceDrawer from "./QuickReferenceDrawer";

/**
 * The panel's shell (SPEC-040 §5.3): the header's pin button with its badge,
 * and the drawer it opens — with the button or `p` — from the right edge.
 */
const meta = {
  component: QuickReferenceDrawer,
  args: {
    count: 3,
    children: <p>Gli elementi fissati.</p>,
  },
  decorators: [
    (Story) => (
      <div className="bg-accent p-2">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof QuickReferenceDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

const heading = () =>
  screen.findByRole("heading", { level: 2, name: "Riferimento rapido" });

export const Closed: Story = {
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", {
      name: "Riferimento rapido, 3 elementi fissati",
    });
    await expect(button).toHaveAttribute("aria-keyshortcuts", "p");
    await expect(button).toHaveTextContent("3");
  },
};

/** No pins: no badge. */
export const NoPins: Story = {
  args: { count: 0 },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Riferimento rapido" })
    ).toHaveTextContent("");
  },
};

/** The button opens it, focus on its heading; Escape closes it. */
export const OpenWithTheButton: Story = {
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: /Riferimento rapido/ });
    await userEvent.click(button);
    await waitFor(async () => expect(await heading()).toHaveFocus());
    await expect(screen.getByText("Gli elementi fissati.")).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByText("Gli elementi fissati.")).toBeNull()
    );
    await expect(button).toHaveFocus();
  },
};

/** `p` opens it and `p` closes it; the close button closes it too. */
export const OpenWithP: Story = {
  play: async ({ userEvent }) => {
    await userEvent.keyboard("p");
    await waitFor(async () => expect(await heading()).toHaveFocus());
    await userEvent.keyboard("p");
    await waitFor(() =>
      expect(screen.queryByText("Gli elementi fissati.")).toBeNull()
    );
    await userEvent.keyboard("p");
    await userEvent.click(
      await screen.findByRole("button", {
        name: "Chiudi il riferimento rapido",
      })
    );
    await waitFor(() =>
      expect(screen.queryByText("Gli elementi fissati.")).toBeNull()
    );
  },
};

/** A native modal dialog owns the keyboard: `p` leaves the drawer shut. */
export const PIgnoredUnderAnotherDialog: Story = {
  play: async ({ userEvent }) => {
    const other = document.createElement("dialog");
    other.append(document.createElement("button"));
    document.body.append(other);
    other.showModal();
    try {
      await userEvent.keyboard("p");
      await new Promise((resolve) => setTimeout(resolve, 100));
      await expect(screen.queryByText("Gli elementi fissati.")).toBeNull();
    } finally {
      other.close();
      other.remove();
    }
  },
};
