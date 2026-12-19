import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { expect, waitFor } from "storybook/test";

import SelectButtonery from "./SelectButtonery";
import { dashboardPath } from "@/i18n/dashboardPath";

/**
 * One filter of a list toolbar (SPEC-037 §5.4), from its field's `PageMeta`
 * options: toggle chips (`aria-pressed`, TD-134), the active one filled ink,
 * or a select once the field has more than eight options.
 */
const meta = {
  component: SelectButtonery,
  args: { fieldKey: "classes" },
  parameters: {
    nextjs: {
      navigation: { pathname: dashboardPath("dnd5e", "/spells"), query: {} },
    },
  },
  decorators: [
    (Story) => (
      <div className="max-w-3xl">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SelectButtonery>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NothingSelected: Story = {
  play: async ({ canvas, userEvent }) => {
    const chips = canvas.getAllByRole("button");
    // "All" is pressed while no option is.
    await expect(chips[0]).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(chips[2]!);
    await waitFor(() => expect(getRouter().replace).toHaveBeenCalled());
  },
};

export const OneSelected: Story = {
  parameters: {
    nextjs: {
      navigation: {
        pathname: dashboardPath("dnd5e", "/spells"),
        query: { classes: "2" },
      },
    },
  },
  play: async ({ canvas }) => {
    const pressed = canvas
      .getAllByRole("button")
      .filter((chip) => chip.getAttribute("aria-pressed") === "true");
    await expect(pressed).toHaveLength(1);
  },
};

export const WithoutAll: Story = {
  args: { isAllButtonOmitted: true },
};

/** A spell's ten levels: past eight options the group is a select. */
export const LongGroupAsSelect: Story = {
  args: { fieldKey: "level" },
  play: async ({ canvas, userEvent }) => {
    const select = canvas.getByRole("combobox");
    await userEvent.selectOptions(select, "3");
    await waitFor(() => expect(getRouter().replace).toHaveBeenCalled());
  },
};
