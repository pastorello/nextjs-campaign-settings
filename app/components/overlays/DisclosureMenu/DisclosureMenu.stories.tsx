import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { DisclosureMenu } from ".";

const meta = {
  component: DisclosureMenu,
  args: {
    label: "Account",
    trigger: "Account",
    triggerClassName:
      "min-h-11 rounded-md border border-rule px-4 focus-ring hover:bg-surface-alt",
    className: "w-56",
    children: (
      <div className="flex flex-col gap-1">
        <a className="flex min-h-11 items-center px-3 focus-ring" href="#a">
          Il mio account
        </a>
        <button
          type="button"
          className="flex min-h-11 items-center px-3 text-left focus-ring"
        >
          Esci
        </button>
      </div>
    ),
  },
  decorators: [
    (Story) => (
      <div className="flex min-h-48 justify-center p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DisclosureMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

const isOpen = (trigger: HTMLElement) =>
  document
    .getElementById(trigger.getAttribute("popovertarget") ?? "")
    ?.matches(":popover-open") ?? false;

export const AlignEnd: Story = {};

export const AlignStart: Story = { args: { align: "start" } };

// Escape, light dismiss and focus return need trusted input events:
// e2e/account-menu.spec.ts covers them.
export const OpensAndMovesFocusIn: Story = {
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("button", {
      name: "Account",
    });
    await userEvent.click(trigger);
    await waitFor(() => expect(isOpen(trigger)).toBe(true));
    await userEvent.tab();
    await expect(document.activeElement).toHaveTextContent("Il mio account");
  },
};
