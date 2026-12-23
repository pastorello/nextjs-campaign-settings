import { beforeEach, describe, expect, it, vi } from "vitest";

import { auth } from "@/auth";
import { ForbiddenError, UnauthorizedError } from "@/app/lib/auth/requireDm";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
const { findFirst, set, remove } = vi.hoisted(() => ({
  findFirst: vi.fn(),
  set: vi.fn(),
  remove: vi.fn(),
}));
vi.mock("@/app/lib/connections/prisma", () => ({
  default: { campaign: { findFirst } },
}));
vi.mock("next/headers", () => ({
  cookies: () => Promise.resolve({ set, delete: remove }),
}));
vi.mock("next-intl/server", () => ({
  getLocale: () => Promise.resolve("en"),
}));
const { redirect } = vi.hoisted(() => ({
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));
vi.mock("@/i18n/navigation", () => ({ redirect }));

import endCampaignPreview from "./endCampaignPreview";
import startCampaignPreview from "./startCampaignPreview";

function signInAs(role: "dm" | "player" | null) {
  vi.mocked(auth).mockResolvedValue(
    (role ? { user: { id: "u", role } } : null) as never
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  signInAs("dm");
  findFirst.mockResolvedValue({
    id: 2,
    title: "Embers",
    system: "daggerheart",
  });
});

describe("startCampaignPreview (SPEC-045)", () => {
  it.each([
    [null, UnauthorizedError],
    ["player", ForbiddenError],
  ] as const)("refuses an account that is %s", async (role, error) => {
    signInAs(role);

    await expect(startCampaignPreview({ campaignId: 2 })).rejects.toThrow(
      error
    );
    expect(set).not.toHaveBeenCalled();
  });

  it("sets a session cookie, then opens the overview of the campaign's system", async () => {
    await expect(startCampaignPreview({ campaignId: 2 })).rejects.toThrow(
      "NEXT_REDIRECT"
    );
    expect(redirect).toHaveBeenCalledWith({
      href: "/dashboard/daggerheart",
      locale: "en",
    });
    // Exact: a `maxAge` would outlive the browser session.
    expect(set).toHaveBeenCalledWith("campaign-preview", "2", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
  });

  it("writes nothing for an archived or missing campaign", async () => {
    findFirst.mockResolvedValue(null);

    await expect(startCampaignPreview({ campaignId: 9 })).resolves.toEqual({
      ok: false,
    });
    expect(set).not.toHaveBeenCalled();
  });

  it.each([{ campaignId: -1 }, { campaignId: "2" }, {}, null])(
    "refuses the malformed input %j without a query",
    async (input) => {
      await expect(startCampaignPreview(input as never)).resolves.toEqual({
        ok: false,
      });
      expect(findFirst).not.toHaveBeenCalled();
      expect(set).not.toHaveBeenCalled();
    }
  );
});

describe("endCampaignPreview (SPEC-045)", () => {
  it("refuses a request without a session", async () => {
    signInAs(null);

    await expect(endCampaignPreview()).rejects.toThrow(UnauthorizedError);
    expect(remove).not.toHaveBeenCalled();
  });

  it.each(["dm", "player"] as const)("clears a %s's cookie", async (role) => {
    signInAs(role);

    await endCampaignPreview();

    expect(remove).toHaveBeenCalledWith("campaign-preview");
  });
});
