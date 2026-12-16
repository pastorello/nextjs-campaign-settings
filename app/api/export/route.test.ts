import { beforeEach, describe, expect, it, vi } from "vitest";
import { unzipSync, strFromU8 } from "fflate";

import { auth } from "@/auth";
import { getTranslations } from "next-intl/server";
import PageType from "@/app/lib/definitions/types/PageType";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("next-intl/server", () => ({ getTranslations: vi.fn() }));
vi.mock("next-intl", async (importOriginal) => importOriginal());

const { fetchSettingData, recordGet, mapGet } = vi.hoisted(() => ({
  fetchSettingData: vi.fn(),
  recordGet: vi.fn(),
  mapGet: vi.fn(),
}));
vi.mock("@/app/lib/data/export/fetchSettingData", () => ({
  default: fetchSettingData,
}));
vi.mock("@/app/lib/storage/defaultRecordImageStore", () => ({
  default: { get: recordGet },
}));
vi.mock("@/app/lib/storage/defaultMapImageStore", () => ({
  default: { get: mapGet },
}));

import { GET } from "./route";

const call = (query = "") =>
  GET(new Request(`http://localhost/api/export${query}`));

const emptyDomains = () =>
  Object.fromEntries(Object.values(PageType).map((p) => [p, []]));

describe("GET /api/export (SPEC-033 T3)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({
      user: { id: "1", name: "dm", role: "dm" },
    } as never);
    vi.mocked(getTranslations).mockResolvedValue(
      ((key: string) => key) as never
    );
    fetchSettingData.mockResolvedValue({
      domains: {
        ...emptyDomains(),
        [PageType.Faction]: [{ id: 1, name: "Gilda" }],
      },
      places: [
        {
          id: 5,
          title: "Kang",
          kind: "region",
          parentId: null,
          mapImage: "kang.webp",
        },
      ],
      landmarks: [],
      images: [],
      bundles: emptyDomains(),
    });
    recordGet.mockResolvedValue(null);
    mapGet.mockResolvedValue({
      data: Buffer.from([1, 2, 3]),
      contentType: "image/webp",
    });
  });

  it("refuses an unauthenticated request, reading nothing", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    expect((await call()).status).toBe(401);
    expect(fetchSettingData).not.toHaveBeenCalled();
  });

  it("refuses a player, reading nothing", async () => {
    vi.mocked(auth).mockResolvedValue({
      user: { id: "2", name: "p", role: "player" },
    } as never);
    expect((await call()).status).toBe(403);
    expect(fetchSettingData).not.toHaveBeenCalled();
  });

  it("returns the setting as a zip download", async () => {
    const response = await call("?locale=en");

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/zip");
    expect(response.headers.get("Content-Disposition")).toMatch(
      /^attachment; filename="setting-\d{4}-\d{2}-\d{2}\.zip"$/
    );
    expect(response.headers.get("Cache-Control")).toBe("no-store");

    const files = unzipSync(new Uint8Array(await response.arrayBuffer()));
    expect(
      (
        JSON.parse(strFromU8(files["data/factions.json"]!)) as {
          records: unknown[];
        }
      ).records
    ).toHaveLength(1);
    expect([...files["images/maps/kang.webp"]!]).toEqual([1, 2, 3]);
    expect(mapGet).toHaveBeenCalledWith("kang.webp");
    expect(getTranslations).toHaveBeenCalledWith({ locale: "en" });
  });

  it("falls back to the default locale for one it does not know", async () => {
    await call("?locale=xx");
    expect(getTranslations).toHaveBeenCalledWith({ locale: "it" });
  });

  it("answers a failed read with an error response, not a broken zip", async () => {
    fetchSettingData.mockRejectedValue(new Error("boom"));
    const response = await call();
    expect(response.status).toBe(500);
  });
});
