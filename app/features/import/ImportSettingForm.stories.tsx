import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import ImportSettingForm, {
  type ImportActionResult,
} from "./ImportSettingForm";
import { domainLabels, problems, summary } from "./importStoryFixtures";

const ok = (): Promise<ImportActionResult> =>
  Promise.resolve({ ok: true, summary });

const zip = () =>
  new File(["zip"], "ambientazione.zip", { type: "application/zip" });

/**
 * The import page's form (SPEC-033 T6): pick an archive, read the dry run's
 * summary or problems, then confirm. The actions are props, so these
 * stories stand in for the server.
 */
const meta = {
  component: ImportSettingForm,
  args: { preview: fn(ok), run: fn(ok), domainLabels },
} satisfies Meta<typeof ImportSettingForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Scegli un archivio" })
    ).toBeVisible();
  },
};

export const SummaryThenImport: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.upload(canvas.getByLabelText("Archivio (.zip)"), zip());
    await expect(
      await canvas.findByRole("heading", { name: "Cosa verrà creato" })
    ).toBeVisible();
    await expect(args.run).not.toHaveBeenCalled();
    // A domain with no records is not listed.
    await expect(canvas.queryByText("Incantesimi")).toBeNull();
    await expect(canvas.getByText("Aldo il Mercante")).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "Importa" }));
    await expect(
      await canvas.findByRole("heading", { name: "Importazione completata." })
    ).toBeVisible();
    await expect(args.run).toHaveBeenCalledOnce();
  },
};

export const Problems: Story = {
  args: {
    preview: fn(() =>
      Promise.resolve({
        ok: false as const,
        problems,
      })
    ),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.upload(canvas.getByLabelText("Archivio (.zip)"), zip());
    await expect(
      await canvas.findByRole("heading", {
        name: "Questo archivio non può essere importato",
      })
    ).toBeVisible();
    await expect(canvas.getByText("Un record non è valido.")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Importa" })).toBeNull();
  },
};
