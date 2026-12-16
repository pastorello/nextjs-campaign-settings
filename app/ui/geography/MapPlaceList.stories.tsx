import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import MapPlaceList from "./MapPlaceList";

/** The places of the map in view, beside it (SPEC-038 T6). */
const meta = {
  component: MapPlaceList,
  decorators: [
    (Story) => (
      <div className="relative flex h-[480px] w-full">
        <div className="flex-1 bg-surface-alt" />
        <Story />
      </div>
    ),
  ],
  args: {
    places: [
      { key: "landmark-a", title: "Locanda del Corvo", kindLabel: "Alloggio" },
      { key: "place-1", title: "Valleferro", kindLabel: "Area" },
      { key: "place-2", title: "Torre di guardia", kindLabel: "Luogo" },
    ],
    unplaced: ["Rovine di Kesh"],
    selectedKey: "place-1",
    onChoose: fn(),
  },
} satisfies Meta<typeof MapPlaceList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, args }) => {
    const list = canvas.getByRole("complementary", { name: "Luoghi" });
    await userEvent.type(within(list).getByRole("searchbox"), "torre");
    await expect(within(list).queryByText("Valleferro")).toBeNull();
    await userEvent.click(
      within(list).getByRole("button", { name: /Torre di guardia/ })
    );
    await expect(args.onChoose).toHaveBeenCalledWith("place-2");
  },
};

export const Empty: Story = { args: { places: [], unplaced: [] } };

/** Below `lg` the list hides behind a button on the map. */
export const PhoneWidth: Story = {
  parameters: {
    viewport: {
      options: {
        phone390: {
          name: "Phone (390px)",
          styles: { width: "390px", height: "844px" },
        },
      },
    },
  },
  globals: { viewport: { value: "phone390", isRotated: false } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("complementary")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Luoghi (3)" }));
    await expect(
      canvas.getByRole("complementary", { name: "Luoghi" })
    ).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "Chiudi l'elenco dei luoghi" })
    );
    await expect(canvas.queryByRole("complementary")).toBeNull();
  },
};
