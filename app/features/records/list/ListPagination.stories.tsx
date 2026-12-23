import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import ListPagination from "./ListPagination";
import { dashboardPath } from "@/i18n/dashboardPath";

/** The kit's pager with its names from the catalogues, as every list draws it. */
const meta = {
  component: ListPagination,
  args: { totalPages: 12 },
  parameters: {
    nextjs: {
      navigation: {
        pathname: dashboardPath("dnd5e", "/spells"),
        query: { page: "5" },
      },
    },
  },
} satisfies Meta<typeof ListPagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TranslatedNames: Story = {
  play: async ({ canvas }) => {
    for (const name of ["Pagina precedente", "Pagina 6", "Pagina successiva"]) {
      await expect(canvas.getByRole("link", { name })).toBeVisible();
    }
  },
};
