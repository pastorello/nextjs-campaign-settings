import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { Button } from "@/app/components/buttons/Button";
import OrderedRowList from "./OrderedRowList";
import RowActions from "./RowActions";

interface Row {
  id: number;
  name: string;
}

const rows: Row[] = [
  { id: 1, name: "Goblin" },
  { id: 2, name: "Orco" },
];

const meta = {
  component: OrderedRowList<Row>,
  args: {
    variant: "nested",
    title: "Creature",
    addLabel: "Aggiungi creatura",
    emptyMessage: "Nessuna creatura.",
    items: rows,
    reorder: fn(() => Promise.resolve({ ok: true as const })),
    moveLabels: ({ name }: Row) => ({
      moveUpLabel: `Sposta su ${name}`,
      moveDownLabel: `Sposta giù ${name}`,
    }),
    deleteItem: fn(() => Promise.resolve()),
    nameOf: (row: Row) => row.name,
    renderForm: (row: Row | undefined, onDone: () => void) => (
      <Button onClick={onDone}>{row ? `Salva ${row.name}` : "Crea"}</Button>
    ),
    renderItem: (row: Row, actions) => (
      <>
        <span>{row.name}</span>
        <RowActions {...actions} />
      </>
    ),
  },
} satisfies Meta<typeof OrderedRowList<Row>>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Nested: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Sposta su Orco" })
    );
    await expect(args.reorder).toHaveBeenCalledWith([2, 1]);
    await expect(
      canvas.getByRole("button", { name: "Sposta su Goblin" })
    ).toBeDisabled();
  },
};

export const EditInPlace: Story = {
  play: async ({ canvas }) => {
    const [, second] = canvas.getAllByRole("listitem");
    await userEvent.click(
      within(second as HTMLElement).getByRole("button", { name: "Modifica" })
    );
    await userEvent.click(canvas.getByRole("button", { name: "Salva Orco" }));
    await expect(
      canvas.queryByRole("button", { name: "Salva Orco" })
    ).not.toBeInTheDocument();
  },
};

export const DeleteAfterConfirm: Story = {
  play: async ({ args, canvas }) => {
    const [first] = canvas.getAllByRole("listitem");
    await userEvent.click(
      within(first as HTMLElement).getByRole("button", { name: "Elimina" })
    );
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: /elimina/i })
    );
    await waitFor(() => expect(args.deleteItem).toHaveBeenCalledWith(rows[0]));
  },
};

export const Section: Story = { args: { variant: "section" } };

export const Empty: Story = {
  args: { items: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Nessuna creatura.")).toBeVisible();
  },
};
