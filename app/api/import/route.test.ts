import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { auth } from "@/auth";
import archiveLimits from "@/app/lib/import/archiveLimits";

vi.mock("@/auth", () => ({ auth: vi.fn() }));

const { previewSettingImport, importSetting } = vi.hoisted(() => ({
  previewSettingImport: vi.fn(),
  importSetting: vi.fn(),
}));
vi.mock("@/app/lib/data/import/previewSettingImport", () => ({
  default: previewSettingImport,
}));
vi.mock("@/app/lib/data/import/importSetting", () => ({
  default: importSetting,
}));

import { POST } from "./route";

const summary = { counts: {}, collisions: {}, missingImages: [] };

// `formData()` is stubbed, as in `maps/upload/route.test.ts`: jsdom's own
// `FormData` does not survive the multipart parser.
function requestWith(archive: unknown, query = "") {
  const request = new NextRequest(`http://localhost/api/import${query}`, {
    method: "POST",
  });
  const formData = vi.spyOn(request, "formData").mockResolvedValue({
    get: (key: string) => (key === "archive" ? archive : null),
  } as unknown as FormData);
  return { request, formData };
}

const sentTo = (action: typeof importSetting) =>
  new TextDecoder().decode(action.mock.calls[0]![0] as Uint8Array);

const signInAs = (role: "dm" | "player" | null) =>
  vi
    .mocked(auth)
    .mockResolvedValue((role && { user: { name: role, role } }) as never);

describe("POST /api/import (TD-175)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    signInAs("dm");
    previewSettingImport.mockResolvedValue({ ok: true, summary });
    importSetting.mockResolvedValue({ ok: true, summary });
  });

  it.each([
    [null, 401],
    ["player", 403],
  ] as const)("refuses %s before reading the upload", async (role, status) => {
    signInAs(role);
    const { request, formData } = requestWith(new Blob(["zip"]));

    expect((await POST(request)).status).toBe(status);
    expect(formData).not.toHaveBeenCalled();
    expect(importSetting).not.toHaveBeenCalled();
  });

  it("imports the archive's bytes", async () => {
    const response = await POST(requestWith(new Blob(["zip"])).request);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, summary });
    expect(sentTo(importSetting)).toBe("zip");
    expect(previewSettingImport).not.toHaveBeenCalled();
  });

  it("only previews when asked for a dry run", async () => {
    await POST(requestWith(new Blob(["zip"]), "?dryRun=1").request);

    expect(sentTo(previewSettingImport)).toBe("zip");
    expect(importSetting).not.toHaveBeenCalled();
  });

  it("answers a refused archive's problems", async () => {
    const refusal = {
      ok: false,
      problems: [{ entry: "manifest.json", code: "missingManifest" }],
    };
    importSetting.mockResolvedValue(refusal);
    const response = await POST(requestWith(new Blob(["zip"])).request);

    expect(response.status).toBe(422);
    expect(await response.json()).toEqual(refusal);
  });

  it.each([
    ["no file", null],
    ["a text field", "zip"],
    ["an empty file", new Blob([])],
  ])("refuses %s", async (_, archive) => {
    const response = await POST(requestWith(archive).request);

    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({
      problems: [{ code: "notAZip" }],
    });
    expect(importSetting).not.toHaveBeenCalled();
  });

  it("refuses a file over the archive cap without reading its bytes", async () => {
    const file = new Blob(["zip"]);
    vi.spyOn(file, "size", "get").mockReturnValue(
      archiveLimits.maxArchiveBytes + 1
    );
    const read = vi.spyOn(file, "arrayBuffer");
    const response = await POST(requestWith(file).request);

    expect(await response.json()).toMatchObject({
      problems: [{ code: "archiveTooLarge" }],
    });
    expect(read).not.toHaveBeenCalled();
    expect(importSetting).not.toHaveBeenCalled();
  });
});
