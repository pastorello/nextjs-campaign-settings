import { beforeEach, describe, expect, it, vi } from "vitest";

import { rectangleFootprint } from "@/app/modules/maps/lib/utils/footprint";
import { auth } from "@/auth";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

// `vi.hoisted` — see createPoi.test.ts for why a plain top-level `const`
// doesn't work here, and why this avoids `vi.mocked(prisma.poi.update)`.
const { update, findUnique, zoneFindMany } = vi.hoisted(() => ({
  update: vi.fn(),
  findUnique: vi.fn(),
  zoneFindMany: vi.fn(),
}));
vi.mock("@/app/lib/connections/prisma", () => ({
  default: {
    poi: { update, findUnique },
    zone: { findMany: zoneFindMany },
  },
}));

import updatePoi from "./updatePoi";

describe("updatePoi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({
      user: { name: "dm", role: "dm" },
    } as never);
    update.mockResolvedValue({});
    findUnique.mockResolvedValue({ zoneId: 3, lat: 1, lng: 2 });
    zoneFindMany.mockResolvedValue([]);
  });

  it("writes a partial payload carrying only the edited field", async () => {
    const result = await updatePoi({ id: 1, title: "Renamed shrine" });

    expect(result).toEqual({ ok: true });
    expect(update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { title: "Renamed shrine" },
    });
  });

  it("refuses to reassign the zone, and writes nothing (SPEC-017 T6)", async () => {
    // `zoneId` left this payload entirely: a landmark's zone is its tree
    // edge, written only by `placeLandmark`, which also carries every
    // attached entity's `zoneId` along with it (ADR-0010). This function
    // could write it and maintained none of that.
    const result = await updatePoi({
      id: 1,
      // @ts-expect-error -- the point of the test: not in `PoiUpdateInput`
      zoneId: 7,
    });

    expect(result.ok).toBe(false);
    expect(update).not.toHaveBeenCalled();
  });

  it("leaves every field untouched when omitted", async () => {
    await updatePoi({ id: 1, title: "Renamed shrine" });

    const call = update.mock.calls[0]?.[0] as { data: object };
    expect(call.data).not.toHaveProperty("zoneId");
    expect(call.data).not.toHaveProperty("category");
  });

  it("rejects a non-positive id without writing", async () => {
    const result = await updatePoi({ id: -1, title: "x" });

    expect(result.ok).toBe(false);
    expect(update).not.toHaveBeenCalled();
  });

  describe("moving the landmark (TD-178)", () => {
    const area = {
      title: "Kang",
      footprint: rectangleFootprint([0, 0], [100, 100]),
    };

    it("moves it onto free ground, checked against its own zone's areas", async () => {
      zoneFindMany.mockResolvedValue([area]);

      const result = await updatePoi({ id: 1, lat: 200, lng: 300 });

      expect(result).toEqual({ ok: true });
      expect(zoneFindMany.mock.calls[0]?.[0]).toMatchObject({
        where: { parentId: 3 },
      });
      expect(update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { lat: 200, lng: 300 },
      });
    });

    it("refuses to move it into a sibling area, and writes nothing", async () => {
      zoneFindMany.mockResolvedValue([area]);

      const result = await updatePoi({ id: 1, lat: 50, lng: 50 });

      expect(result).toMatchObject({
        ok: false,
        errors: {
          lat: [{ key: "pointInsideArea", values: { title: "Kang" } }],
        },
      });
      expect(update).not.toHaveBeenCalled();
    });

    it("checks a single moved coordinate with the stored other one", async () => {
      zoneFindMany.mockResolvedValue([area]);
      findUnique.mockResolvedValue({ zoneId: 3, lat: 200, lng: 50 });

      const result = await updatePoi({ id: 1, lat: 50 });

      expect(result.ok).toBe(false);
      expect(update).not.toHaveBeenCalled();
    });

    it("lets a landmark already inside an area be renamed", async () => {
      zoneFindMany.mockResolvedValue([area]);
      findUnique.mockResolvedValue({ zoneId: 3, lat: 50, lng: 50 });

      const result = await updatePoi({ id: 1, title: "x", lat: 50, lng: 50 });

      expect(result).toEqual({ ok: true });
    });

    it("refuses a landmark that no longer exists", async () => {
      findUnique.mockResolvedValue(null);

      const result = await updatePoi({ id: 1, lat: 50, lng: 50 });

      expect(result).toMatchObject({
        ok: false,
        errors: { id: [{ key: "landmarkNotFound" }] },
      });
    });
  });
});
