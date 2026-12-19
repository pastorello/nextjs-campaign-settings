import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ExportDomain } from "@/app/lib/utils/export/exportManifest";

const { requireDmPage, previewSettingImport, importSetting } = vi.hoisted(
  () => ({
    requireDmPage: vi.fn(),
    previewSettingImport: vi.fn(),
    importSetting: vi.fn(),
  })
);
vi.mock("next-intl/server", () => ({
  getTranslations: () => Promise.resolve((key: string) => key),
}));
vi.mock("@/app/lib/auth/requireDmPage", () => ({ default: requireDmPage }));
vi.mock("@/app/lib/data/import/previewSettingImport", () => ({
  default: previewSettingImport,
}));
vi.mock("@/app/lib/data/import/importSetting", () => ({
  default: importSetting,
}));
const { formProps } = vi.hoisted(() => ({
  formProps: vi.fn(),
}));
vi.mock("@/app/features/import/ImportSettingForm", () => ({
  default: (props: { domainLabels: Record<ExportDomain, string> }) => {
    formProps(props);
    return <p>import form</p>;
  },
}));

import ImportPage from "./page";

describe("ImportPage (SPEC-033 T6)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireDmPage.mockResolvedValue(undefined);
  });

  it("guards itself, then hands the form both actions and every domain's name", async () => {
    render(await ImportPage());

    expect(requireDmPage).toHaveBeenCalled();
    expect(
      screen.getByRole("heading", { name: "common.import.title" })
    ).toBeInTheDocument();
    const props = formProps.mock.calls[0]![0] as {
      preview: unknown;
      run: unknown;
      domainLabels: Record<string, string>;
    };
    expect(props.preview).toBe(previewSettingImport);
    expect(props.run).toBe(importSetting);
    expect(props.domainLabels).toMatchObject({
      places: "common.export.places",
      landmarks: "common.export.landmarks",
      npc: expect.stringMatching(/\.title$/) as string,
    });
  });

  it("renders nothing for someone who is not the DM", async () => {
    requireDmPage.mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(ImportPage()).rejects.toThrow("NEXT_REDIRECT");
    expect(formProps).not.toHaveBeenCalled();
  });
});
