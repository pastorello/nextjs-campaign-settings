import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent } from "storybook/test";

import { Button } from ".";

const meta = {
  component: Button,
  args: { children: "Salva", onClick: fn() },
  argTypes: {
    variant: {
      control: "select",
      options: [
        "primary",
        "secondary",
        "danger",
        "neutral",
        "ghost",
        "ghostDanger",
      ],
    },
    size: { control: "select", options: ["md", "lg"] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Salva" }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Button>Salva</Button>
      <Button variant="secondary">Duplica</Button>
      <Button variant="danger">Elimina</Button>
      <Button variant="neutral">Chiudi</Button>
      <Button variant="ghost">Annulla</Button>
      <Button variant="ghostDanger">Rimuovi</Button>
    </div>
  ),
};

export const Large: Story = { args: { size: "lg" } };

export const FullWidth: Story = { args: { isFullWidth: true } };

export const Disabled: Story = { args: { disabled: true } };

export const Pending: Story = {
  args: { isPending: true, children: "Salvataggio…" },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Salvataggio…" });
    await userEvent.tab();
    await expect(button).toHaveFocus();
    await expect(button).toHaveAttribute("aria-busy", "true");
    await userEvent.keyboard("{Enter}");
    await expect(args.onClick).not.toHaveBeenCalled();
  },
};

export const Pressed: Story = {
  args: { variant: "neutral", "aria-pressed": true, children: "Livello 1" },
};

export const LongText: Story = {
  args: {
    children: "Aggiungi una creatura all'incontro della prossima sessione",
  },
};
