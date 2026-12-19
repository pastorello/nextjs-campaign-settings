import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import DhClassFirstFeatureFields from "./DhClassFirstFeatureFields";

const meta = {
  component: DhClassFirstFeatureFields,
  args: {
    value: { firstFeatureName: "", firstFeatureText: "" },
    onChange: fn(),
    errors: {},
  },
} satisfies Meta<typeof DhClassFirstFeatureFields>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByText("Primo privilegio di classe")).toBeVisible();
    await userEvent.type(canvas.getAllByRole("textbox")[0]!, "V");
    await expect(args.onChange).toHaveBeenCalledWith({
      firstFeatureName: "V",
      firstFeatureText: "",
    });
  },
};
