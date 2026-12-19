import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import FilterBar from "./FilterBar";
import SelectButtonery from "@/app/features/records/filters/SelectButtonery";
import { dashboardPath } from "@/i18n/dashboardPath";

/**
 * The raised panel holding a list's filter groups (SPEC-037 §5.4): here the
 * spell list's, a row of class chips and the level select.
 */
const meta = {
  component: FilterBar,
  args: {
    children: (
      <>
        <SelectButtonery fieldKey="classes" isAllButtonOmitted />
        <SelectButtonery fieldKey="level" />
      </>
    ),
  },
  parameters: {
    nextjs: {
      navigation: {
        pathname: dashboardPath("dnd5e", "/spells"),
        query: { classes: "1" },
      },
    },
  },
} satisfies Meta<typeof FilterBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SpellFilters: Story = {
  play: async ({ canvas }) => {
    await canvas.findByRole("region", { name: "Filtri" });
  },
};
