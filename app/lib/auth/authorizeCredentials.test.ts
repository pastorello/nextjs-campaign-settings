import { beforeEach, describe, expect, it, vi } from "vitest";

const { findUnique, compare } = vi.hoisted(() => ({
  findUnique: vi.fn(),
  compare: vi.fn(),
}));
vi.mock("@/app/lib/connections/prisma", () => ({
  default: { users: { findUnique } },
}));
vi.mock("bcrypt", () => ({ default: { compare } }));
vi.mock("@/app/lib/notifications/logServerIssue", () => ({
  default: vi.fn(),
}));

import authorizeCredentials from "./authorizeCredentials";

const row = {
  id: "u1",
  name: "Mira",
  email: "mira@example.test",
  password: "hash",
  role: "player",
  active: true,
};
const credentials = { email: "mira@example.test", password: "secret1" };

describe("authorizeCredentials", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findUnique.mockResolvedValue(row);
    compare.mockResolvedValue(true);
  });

  it("returns the row for a matching password on an active account", async () => {
    await expect(authorizeCredentials(credentials)).resolves.toBe(row);
  });

  it("matches the email however it was capitalised", async () => {
    await authorizeCredentials({
      email: " Mira@Example.TEST ",
      password: "secret1",
    });

    expect(findUnique).toHaveBeenCalledWith({
      where: { email: "mira@example.test" },
    });
  });

  it("refuses a wrong password", async () => {
    compare.mockResolvedValue(false);

    await expect(authorizeCredentials(credentials)).resolves.toBeNull();
  });

  // SPEC-022 T1: a disabled account, or a DM sign-up awaiting activation.
  it("refuses an inactive account even with the right password", async () => {
    findUnique.mockResolvedValue({ ...row, active: false });

    await expect(authorizeCredentials(credentials)).resolves.toBeNull();
  });

  it("refuses an unknown email", async () => {
    findUnique.mockResolvedValue(null);

    await expect(authorizeCredentials(credentials)).resolves.toBeNull();
  });

  // TD-182: without a comparison, a quick refusal would tell an email with no
  // account from one with a wrong password.
  it("spends a comparison of the same cost on an unknown email", async () => {
    findUnique.mockResolvedValue(null);

    await authorizeCredentials(credentials);

    expect(compare).toHaveBeenCalledWith(
      credentials.password,
      expect.stringMatching(/^\$2b\$10\$[./A-Za-z0-9]{53}$/)
    );
  });

  it("refuses malformed credentials without querying", async () => {
    await expect(
      authorizeCredentials({ email: "not-an-email", password: "x" })
    ).resolves.toBeNull();
    expect(findUnique).not.toHaveBeenCalled();
  });
});
