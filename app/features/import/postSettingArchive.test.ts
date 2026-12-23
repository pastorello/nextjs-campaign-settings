import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  importSettingArchive,
  previewSettingArchive,
} from "./postSettingArchive";

const fetchMock = vi.fn();
const answer = (body: unknown, status: number) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));

describe("postSettingArchive (TD-175)", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ["the dry run", previewSettingArchive, "/api/import?dryRun=1"],
    ["the import", importSettingArchive, "/api/import"],
  ])("posts %s to its route", async (_, send, url) => {
    answer({ ok: true, summary: {} }, 200);
    const body = new FormData();

    expect(await send(body)).toEqual({ ok: true, summary: {} });
    expect(fetchMock).toHaveBeenCalledWith(url, { method: "POST", body });
  });

  it("answers a refused archive's problems", async () => {
    const refusal = { ok: false, problems: [{ entry: "x", code: "notAZip" }] };
    answer(refusal, 422);
    expect(await importSettingArchive(new FormData())).toEqual(refusal);
  });

  it.each([401, 403, 413, 500])("throws on a %i", async (status) => {
    answer({ error: "no" }, status);
    await expect(importSettingArchive(new FormData())).rejects.toThrow(
      String(status)
    );
  });
});
