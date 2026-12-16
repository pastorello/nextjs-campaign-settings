import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import type { ExportDomain } from "@/app/lib/utils/export/exportManifest";
import type { ImportSummary } from "@/app/lib/import/summarizeArchive";
import ImportSettingForm, {
  type ImportActionResult,
} from "./ImportSettingForm";

const domainLabels = {
  places: "Luoghi",
  landmarks: "Luoghi di interesse",
  factions: "Fazioni",
  npc: "PNG",
  spells: "Incantesimi",
} as Record<ExportDomain, string>;

const summary: ImportSummary = {
  counts: {
    places: 12,
    landmarks: 30,
    factions: 4,
    npc: 25,
    spells: 0,
  } as Record<ExportDomain, number>,
  collisions: { npc: ["Aldo il Mercante"] },
  missingImages: ["images/records/ritratto.webp"],
};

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
        problems: [
          {
            entry: "data/npc.json › #3 (id 9) › name",
            code: "invalidRecord" as const,
            detail: "Campo obbligatorio",
          },
          { entry: "manifest.json", code: "newerFormat" as const, detail: "2" },
        ],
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
