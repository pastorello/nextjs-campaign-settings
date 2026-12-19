import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { human, systems } from "@/.storybook/fixtures/calendar";
import { toSessionNoteDraft } from "./sessionNoteDraft";
import SessionNoteInputs from "./SessionNoteInputs";

const meta = {
  component: SessionNoteInputs,
  args: {
    draft: toSessionNoteDraft(undefined, "Sessione 3", null),
    onChange: fn(),
    adventureOptions: [{ label: "Il faro spento", value: 2 }],
    systems,
    displaySystemId: human.id,
  },
} satisfies Meta<typeof SessionNoteInputs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NewEntry: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByDisplayValue("Sessione 3")).toBeVisible();
  },
};

export const NoDateSystems: Story = {
  args: { systems: [] },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("checkbox", { name: /mondo/i })
    ).not.toBeInTheDocument();
  },
};
