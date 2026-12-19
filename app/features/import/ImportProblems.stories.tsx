import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import ImportProblems from "./ImportProblems";
import { problems } from "./importStoryFixtures";

const meta = {
  component: ImportProblems,
  args: { problems, onChooseAnother: fn() },
} satisfies Meta<typeof ImportProblems>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByText("(Campo obbligatorio)")).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "Scegli un altro archivio" })
    );
    await expect(args.onChooseAnother).toHaveBeenCalledOnce();
  },
};
