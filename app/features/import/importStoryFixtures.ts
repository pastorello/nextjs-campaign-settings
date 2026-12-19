import type ArchiveProblem from "@/app/lib/import/ArchiveProblem";
import type { ImportSummary } from "@/app/lib/import/summarizeArchive";
import type { ExportDomain } from "@/app/lib/utils/export/exportManifest";

export const domainLabels = {
  places: "Luoghi",
  landmarks: "Luoghi di interesse",
  factions: "Fazioni",
  npc: "PNG",
  spells: "Incantesimi",
} as Record<ExportDomain, string>;

export const summary: ImportSummary = {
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

export const problems: ArchiveProblem[] = [
  {
    entry: "data/npc.json › #3 (id 9) › name",
    code: "invalidRecord",
    detail: "Campo obbligatorio",
  },
  { entry: "manifest.json", code: "newerFormat", detail: "2" },
];
