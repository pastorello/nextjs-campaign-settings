import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import ListboxSelect from "./ListboxSelect";

const options = [
  { value: 1, label: "Bardo" },
  { value: 2, label: "Chierico" },
  { value: 3, label: "Druido" },
];

/** The listbox behind `Select` for multiple choice and grouped options. */
const meta = {
  component: ListboxSelect,
  args: { label: "Classi", value: [], multiple: true, onChange: fn(), options },
  decorators: [
    (Story) => (
      <div className="w-64 pb-48">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ListboxSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button")).toHaveTextContent("Seleziona...");
  },
};

export const Chosen: Story = { args: { value: [1, 3] } };

export const Grouped: Story = {
  args: {
    multiple: false,
    value: "",
    options: [],
    groups: [
      { label: "Incantatori", options: options.slice(0, 2) },
      { label: "Natura", options: options.slice(2) },
    ],
  },
};
