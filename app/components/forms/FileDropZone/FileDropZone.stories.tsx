import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import FileDropZone from ".";

/**
 * The one upload control (SPEC-038 T2), shared by the image field, the world
 * form and the map upload. It only hands the file over; these stories keep
 * its name to show what a form that uploads on submit draws.
 */
const meta = {
  component: FileDropZone,
  args: {
    label: "Mappa",
    buttonLabel: "Scegli un'immagine",
    hint: "oppure trascinala qui. PNG, JPEG o WebP, fino a 10 MB.",
    onFile: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[480px]">
        <Story />
      </div>
    ),
  ],
  render: function Render(args) {
    const [name, setName] = useState<string | null>(args.fileName ?? null);
    return (
      <FileDropZone
        {...args}
        fileName={name}
        onFile={(file) => {
          setName(file.name);
          args.onFile(file);
        }}
      />
    );
  },
} satisfies Meta<typeof FileDropZone>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Scegli un'immagine" })
    ).toBeVisible();
    await expect(canvas.queryByText(/Choose File/)).toBeNull();
  },
};

export const Chosen: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.upload(
      canvas.getByLabelText("Mappa"),
      new File(["png"], "mondo.png", { type: "image/png" })
    );
    await expect(args.onFile).toHaveBeenCalledOnce();
    await expect(canvas.getByText("mondo.png")).toBeVisible();
  },
};

export const WithError: Story = {
  args: { error: "Questo formato non è supportato." },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toBeVisible();
  },
};
