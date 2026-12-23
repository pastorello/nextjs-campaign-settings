import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Session } from "next-auth";

const { findUnique } = vi.hoisted(() => ({ findUnique: vi.fn() }));
vi.mock("@/app/lib/connections/prisma", () => ({
  default: { users: { findUnique } },
}));

import passwordFingerprint from "./passwordFingerprint";
import { jwt, session } from "./sessionCallbacks";

const fingerprint = passwordFingerprint("hash");

describe("jwt callback (SPEC-022 T1)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("takes the role from the row at sign-in, without a query", async () => {
    const token = await jwt({
      token: { sub: "u1" },
      user: { id: "u1", role: "dm", password: "hash" },
    });

    expect(token).toEqual({
      sub: "u1",
      role: "dm",
      passwordFingerprint: fingerprint,
    });
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("refuses a sign-in whose row carries no known role", async () => {
    await expect(
      jwt({
        token: { sub: "u1" },
        user: { id: "u1", role: "admin", password: "hash" },
      })
    ).resolves.toBeNull();
  });

  it("re-reads the row on a later call, so a demotion applies at once", async () => {
    findUnique.mockResolvedValue({
      role: "player",
      active: true,
      password: "hash",
    });

    const token = await jwt({
      token: { sub: "u1", role: "dm", passwordFingerprint: fingerprint },
    });

    expect(findUnique).toHaveBeenCalledWith({
      where: { id: "u1" },
      select: { role: true, active: true, password: true },
    });
    expect(token).toEqual({
      sub: "u1",
      role: "player",
      passwordFingerprint: fingerprint,
    });
  });

  it("supplies the role of a token that carries none", async () => {
    findUnique.mockResolvedValue({
      role: "dm",
      active: true,
      password: "hash",
    });

    await expect(
      jwt({ token: { sub: "u1", passwordFingerprint: fingerprint } })
    ).resolves.toEqual({
      sub: "u1",
      role: "dm",
      passwordFingerprint: fingerprint,
    });
  });

  it("ends the session of a disabled account", async () => {
    findUnique.mockResolvedValue({
      role: "dm",
      active: false,
      password: "hash",
    });

    await expect(
      jwt({
        token: { sub: "u1", role: "dm", passwordFingerprint: fingerprint },
      })
    ).resolves.toBeNull();
  });

  it("ends a session opened with an earlier password (TD-181)", async () => {
    findUnique.mockResolvedValue({
      role: "dm",
      active: true,
      password: "new hash",
    });

    await expect(
      jwt({
        token: { sub: "u1", role: "dm", passwordFingerprint: fingerprint },
      })
    ).resolves.toBeNull();
  });

  it("ends a session from before fingerprints (TD-181)", async () => {
    findUnique.mockResolvedValue({
      role: "dm",
      active: true,
      password: "hash",
    });

    await expect(jwt({ token: { sub: "u1" } })).resolves.toBeNull();
  });

  it("ends the session of a deleted account", async () => {
    findUnique.mockResolvedValue(null);

    await expect(
      jwt({
        token: { sub: "u1", role: "dm", passwordFingerprint: fingerprint },
      })
    ).resolves.toBeNull();
  });

  it("ends a session whose token names no account", async () => {
    await expect(jwt({ token: {} })).resolves.toBeNull();
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("keeps the token when the database cannot be reached", async () => {
    findUnique.mockRejectedValue(new Error("ECONNREFUSED"));
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    await expect(
      jwt({
        token: { sub: "u1", role: "dm", passwordFingerprint: fingerprint },
      })
    ).resolves.toEqual({
      sub: "u1",
      role: "dm",
      passwordFingerprint: fingerprint,
    });
    consoleError.mockRestore();
  });
});

describe("session callback", () => {
  it("exposes the account's id and role", () => {
    const result = session({
      session: { user: { name: "Mira" }, expires: "" } as Session,
      token: { sub: "u1", role: "player" },
    });

    expect(result.user).toMatchObject({ id: "u1", role: "player" });
  });
});
